# Plano: a fatia vertical da `takt-web-app` (sub-plano 1b do marco 2)

| Campo | Valor |
| --- | --- |
| Status | Concluído (18/12/2026); aprovado em 16/12/2026 |
| Data | 16/12/2026 |
| Pedido | "mergeado, pode planejar o 1b" (16/12/2026); às três perguntas do planejamento (caixas e reprodução, indicador, navegadores do CI) o usuário respondeu "concordo com as três recomendações" |
| Contexto | [Roteiro do marco 2](2026-12-16-roteiro-marco-2.md), linha 1b, "Interfaces entre sub-planos" e "Segurança"; [UC-I18-001](../product/use-cases/uc-i18-001-escolher-idioma.md); [regras de idioma](../product/rules/i18n.md); RN-SIM-001, 003 e 012 em [simulation.md](../product/rules/simulation.md); [ADR-0001](../adr/0001-monorepo-nx-e-nomes.md), [ADR-0009](../adr/0009-estrategia-de-testes.md), [ADR-0010](../adr/0010-qualidade-e-ci.md), [ADR-0012](../adr/0012-front-end.md); pesquisa [Pilha do marco 2](../research/pilha-do-marco-2.md); [`workspace.md`](../architecture/workspace.md); [`code-style.md`](../architecture/code-style.md) |
| Roteiro | [Roteiro do marco 2](2026-12-16-roteiro-marco-2.md), sub-plano 1b |

**Objetivo:** a `takt-web-app` abre no idioma do navegador, troca entre português e inglês, roda o cenário "Atual" da fábrica de exemplo num Web Worker, mostra a vazão e o WIP médio com intervalo de confiança e desenha uma caixa 3D por elemento com as peças no fim da primeira replicação, tudo testado, com o teste de ponta a ponta no build de produção provando que o motor empacotado dá os mesmos números que no Node.

**Arquitetura:** app React Router 8 em modo *framework* com `ssr: false`, escrita à mão em `apps/takt-web-app/` (o gerador do Nx cria React Router 7 com SSR; pesquisa, seção 3). Código por funcionalidade em `app/` (`i18n/`, `plant/`, `store/`, `simulation/`, `results/`, `scene/`). O `clientLoader` da rota raiz lê o idioma inicial e valida a planta de exemplo uma vez; um store Zustand criado por fábrica guarda a planta, o idioma e a execução; um Worker roda o `run` do motor e devolve o resultado por clone estruturado (as colunas do log são do sub-plano 2). Testes em dois projetos do Vitest: Node (funções puras, store, Worker, cena pelo `@react-three/test-renderer`) e modo navegador no Chromium (componentes); Playwright sobre o build.

**Regras e registros:** UC-I18-001; RN-I18-001; RN-SIM-001, RN-SIM-003, RN-SIM-012; ADR-0001 (tags e fronteiras), ADR-0009, ADR-0010, ADR-0012 (itens 1, 3, 4, 7, 9, 11; "Em aberto"), ADR-0013 (erro inesperado), PDR-0016, PDR-0020.

## Restrições globais

- Versões exatas (`saveExact`), todas com 7 dias ou mais na data da instalação (`minimumReleaseAge`); o `pnpm install` recusa as mais novas (a família `react-router` 8.5.4 completa 7 dias em 16/12/2026, 19:28 UTC). A branch do 1b parte da `origin/main` com o PR #19 (Nx 24.1.1, Vite 8.4.2, Playwright 1.65.2). Nenhuma pode ter script de instalação novo sem decisão (`strictDepBuilds`); se o `pnpm install` acusar um, parar e perguntar.
- **Dependências da app** (`apps/takt-web-app/package.json`): `react` e `react-dom` 19.3.1; `react-router` 8.5.4; `use-intl` 4.16.1; `zustand` 5.1.0; `three` 0.186.1; `@react-three/fiber` 9.8.2; `@takt/sim-engine` e `@takt/plant-schema` como `workspace:*`.
- **Ferramentas na raiz** (`devDependencies`): `@react-router/dev` 8.5.4; `@nx/react` e `@nx/playwright` 24.1.1; `@playwright/test` 1.65.2; `tailwindcss` e `@tailwindcss/vite` 4.3.5; `@types/react` 19.3.3; `@types/react-dom` 19.3.0; `@types/three` 0.186.0; `@react-three/test-renderer` 9.1.1; `vitest-browser-react` 2.3.0; `eslint-plugin-react-hooks` 7.1.1; `eslint-plugin-react-refresh` 0.5.8. Fonte das versões: pesquisa, seção 1, e o registro do npm em 16/12/2026 (a família `react-router` sobe para 8.5.4 porque o `@react-router/dev` 8.5.3 só aceita o `react-router` 8.5.3).
- Fora do 1b: drei, Base UI, shadcn, ECharts, TanStack Query, React Compiler (decisão D-a de 16/12/2026), `@testing-library/*`.
- Tags do projeto: `type:app`, `scope:web` (ADR-0001, item 5).
- Idiomas: `pt-BR` (padrão) e `en` (PDR-0016). Chave de armazenamento da preferência: `takt.locale`.
- Cenário rodado: `base` ("Atual") de `libs/plant-schema/examples/demo-line.json`, com `recordLog: false` (o log só é usado a partir do sub-plano 2).
- Versão do motor no teste de determinismo: `ENGINE_VERSION` 0.4.0 (`libs/sim-engine/src/version.ts`).
- Testes: AAA sem comentários, um Act, sem lógica, nomes com o ID da regra ou do caso de uso (ADR-0009). TDD em RN-I18-001, RN-SIM-003 e RN-SIM-012. Cobertura de 90% de linhas e de ramos na app (ADR-0009).
- Commits: o escopo da app é `takt-web-app` (commitlint).

## Decisões tomadas com o usuário

| Pergunta | Resposta | Data |
| --- | --- | --- |
| React Compiler (D-a) | Não no marco 2; as regras de lint do Compiler entram pelo `eslint-plugin-react-hooks` | 16/12/2026 |
| Testes de componente (D-b) | Modo navegador do Vitest para componentes; Node para funções puras, store e cena | 16/12/2026 |
| "Um Act por teste" no ponta a ponta (D-c) | Mantém o ADR-0009: os passos anteriores ficam no Arrange | 16/12/2026 |
| Atualizar Nx, Vite e Playwright antes | Feito no PR #19 | 16/12/2026 |
| Caixas e reprodução no 1b | Caixas 3D com o R3F, uma por elemento; as peças no fim da primeira replicação, lidas do `finalState`, sem relógio; toda a reprodução fica no sub-plano 5 (o roteiro dizia "a reprodução das contagens de peças") | 16/12/2026 |
| Indicador do painel | Dois: vazão e WIP médio, cada um com média e intervalo de 95%; o teste de ponta a ponta compara os dois bit a bit, porque a vazão é contagem e quase nunca muda com uma diferença mínima num sorteio, e o WIP médio muda (estimativa); o roteiro dizia "um indicador" | 16/12/2026 |
| Navegadores do Playwright no CI ("Em aberto" do ADR-0009) | Só o Chromium em cada PR, também para os testes de componente; nenhum no noturno por enquanto (Firefox headless no Linux sem WebGL2; pesquisa, seção 5). Registrado no `workspace.md`, sem registro novo: é fácil de reverter | 16/12/2026 |
| Teste de lint "a app não importa a `takt-core-api`" do roteiro | Fica para quando existir a `takt-core-api` (marco 4): com uma app só, a regra "app não depende de app" não tem como ser exercitada. No 1b, o teste é "biblioteca compartilhada não importa a app"; o roteiro ganha a nota na T9 | 16/12/2026 |
| Convenções de React P1 a P18 | Entram na seção 9 do guia com a aprovação deste plano (pesquisa, seção 6) | ao aprovar |

Decisões do autor, dentro das aceitas: o `e2e` fica dentro da própria app (alvo `e2e` da `takt-web-app`, como o roteiro lista), sem projeto `-e2e` separado; `vitest-browser-react` no lugar do `@testing-library/react` (do próprio Vitest, uma dependência a menos; a P15 da pesquisa vale igual, com o `getByRole` do `vitest-browser-react` e o `userEvent` de `vitest/browser`, e o texto da seção 9 do guia cita a biblioteca usada); textos das perguntas dos três modos (RN-SIM-012), tirados do exemplo da regra, do PDR-0020 (decisão, contexto) e do exemplo da RN-SIM-011, revistos no sub-plano 4; o seletor de idioma é um `<select>` nativo (a Base UI entra no sub-plano 4); a vazão e o WIP médio aparecem com uma casa decimal (o sub-plano 4 revê o formato de cada indicador); sem `@vitejs/plugin-react` (o `reactRouter()` cuida do build; nos testes, o JSX passa pela transformação padrão do Vite, conferida na tarefa 1).

## Foco de revisão

1. `navigator.languages` vazio: abre em português.
2. Variantes regionais e maiúsculas (`pt-PT`, `EN-gb`): valem pelo idioma principal; a primeira da lista que for português ou inglês vence (`['es', 'en-GB', 'pt']` abre em inglês).
3. Valor guardado inválido (`fr`, vazio, `{"a":1}`): é ignorado e vale o idioma do navegador.
4. Armazenamento bloqueado: o acesso ao `localStorage` lança, o `getItem` lança, o `setItem` lança. Nada quebra; a troca vale até a página fechar (UC-I18-001, 4a).
5. Dois cliques seguidos em "Rodar": uma execução só (botão desabilitado e guarda no `runScenario`).
6. O Worker manda uma mensagem fora do formato: a execução falha com a mensagem genérica, sem quebrar a página.
7. O Worker dispara `error` (o arquivo não carrega ou morre): a execução falha com a mensagem genérica, o botão volta a funcionar e a próxima execução cria um Worker novo (UC-SIM-005, \*b).
8. O motor lança dentro do Worker: a página recebe `unexpectedError` e mostra a mensagem genérica (no 1b todo erro é inesperado; o sub-plano 2 separa os esperados).
9. Indicador sem intervalo (`halfWidth` nulo), sem valor (`mean` nulo) ou com valor em menos replicações que o total: mostra o que a RN-SIM-003 manda.
10. Trocar o idioma com a execução em curso ou terminada: o resultado e a execução continuam (UC-I18-001, passo 3).
11. A planta de exemplo inválida ao carregar (defeito do pacote): a página de erro genérica, bilíngue, sem chave de tradução.
12. Elementos que não guardam peças (saída e refugo) não aparecem na lista de peças; um elemento com zero peças aparece com "nenhuma peça".
13. Navegador sem WebGL2: fora do 1b; o aviso e o resto da app funcionando são do sub-plano 3 (UC-SIM-006, \*b). No 1b a rota deve cair na página de erro (estimativa: não conferido no R3F). Sem publicação no marco 2, o risco é só local.

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| XSS (ADR-0012) | Nenhum HTML vindo de dado: `id`s e números como texto pelo React; `dangerouslySetInnerHTML` proibido por lint na app | T1: `rejects dangerouslySetInnerHTML in the web app` |
| Segredo no pacote estático (ADR-0012, ADR-0001) | Nenhuma variável de ambiente na app no marco 2; gitleaks no pre-commit e no CI | — (nada a testar: não há variável) |
| Pré-renderização vazando dado (ADR-0012) | Nenhuma página pré-renderizada; o `HydrateFallback` não tem dado | T1: o build não tem `prerender` (revisão) |
| Mensagem malformada do Worker (ADR-0012) | Conferência do `type` e do campo de topo nos dois sentidos; o sub-plano 2 completa | T5: `rejects a worker message that is not a simulation response`, `answers an unknown request with unexpectedError` |
| Motor no DOM ou na rede (ADR-0011) | O motor roda no Worker; as proibições do motor já são testadas | — (já coberto em `libs/sim-engine/src/lint-conformance.spec.ts`) |
| Fronteira violada (ADR-0001) | Biblioteca compartilhada não importa a app; o teste "app não importa app" fica para quando existir a segunda app (`takt-core-api`, marco 4) | T1: `rejects importing the web app in a shared library` |
| Dependências abandonadas ou maliciosas (ADR-0010, ADR-0012) | Versões fixadas da pesquisa; 7 dias; `strictDepBuilds`; `pnpm audit` no CI; sem `echarts-for-react` | T1: `pnpm install` sem script novo |
| Worker inline exigindo `blob:` na CSP futura | Worker como arquivo separado, `new Worker(new URL(...), { type: 'module' })`; sem `?worker&inline` | T5 (revisão) |
| Dado pessoal no navegador (ADR-0007) | Só a preferência de idioma (`pt-BR` ou `en`) fica no `localStorage` | T3 |
| Execução que trava a página | O motor no Worker, com os tetos padrão; a fábrica de exemplo roda em cerca de 1 s (estimativa do roteiro) | T5, T7 |

## Plano de testes

| Requisito, regra ou linha do foco | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| Lint da app, fronteiras, XSS | Conformidade do lint (Node) | `accepts the use-intl AppConfig augmentation`, `rejects importing a test helper outside a spec`, `accepts a component in PascalCase`, `accepts a default export in a route module`, `rejects a default export outside the route modules`, `rejects a hook called conditionally`, `rejects exporting a value next to a component`, `rejects dangerouslySetInnerHTML in the web app`, `rejects importing the web app in a shared library` | T1 |
| Planta de exemplo exportada e validada | Unitário (Node) | `exports the demo plant through its package path` (esquema); `loads the demo plant when it is valid`, `throws with the issue codes when the demo plant is invalid` | T2 |
| RN-I18-001, foco 1 a 4 | Unitário (Node), TDD | ver T3 | T3 |
| Mensagens dos dois idiomas | Unitário (Node) | `both languages have the same message keys`, `every plural message has a =0 case` | T3 |
| UC-I18-001, passos 2 e 3; foco 10 | Componente (navegador) e store | `UC-I18-001: choosing English shows the interface in English`, `UC-I18-001: choosing a language sets the document language`, `UC-I18-001: the language select works from the keyboard`, `UC-I18-001: choosing a language keeps the run` | T4 |
| Store | Unitário (Node) | ver T4 | T4 |
| Worker, foco 5 a 8 | Unitário (Node) | ver T5 | T5 |
| RN-SIM-003, foco 9 | Componente (navegador), TDD | ver T6 | T6 |
| RN-SIM-012 | Componente (navegador), TDD | `RN-SIM-012: the result shows its mode and the question it answers` | T6 |
| Lista de peças, foco 12 | Unitário e componente | ver T6 | T6 |
| Caixas da cena | Cena (Node, test-renderer) | `draws one box per element`, `places each box on its grid cell` | T7 |
| RN-SIM-001 no build | Node + ponta a ponta | `RN-SIM-001: the demo plant runs to the pinned indicators in Node`; `RN-SIM-001: the production build runs the demo plant to the same indicators as Node` | T8 |
| UC-I18-001 no navegador real | Ponta a ponta | `UC-I18-001: opens in the browser language`, `UC-I18-001: switches the language without reloading`, `UC-I18-001: opens in the chosen language on the next visit` | T8 |
| WebGL2 no CI | Ponta a ponta | `the CI browser has WebGL2` | T8 |

- **Níveis:** unitário para funções puras, store e Worker; componente no modo navegador para o que o usuário vê e usa (foco, teclado, formatação do idioma); cena pelo estado que desenha (`@react-three/test-renderer`, Node), nunca por pixel; ponta a ponta no build de produção, no Chromium. Integração e API não se aplicam: não há banco nem servidor.
- **Dados:** a planta de exemplo real para o Worker e o determinismo; resultados e `Estimate`s montados à mão por fábricas locais nos testes de componente; um `localStorage` falso por teste (objeto com `getItem` e `setItem`) e um que lança.
- **Metas:** 90% de linhas e de ramos na app, com o CI falhando abaixo. Exclusões, cada uma com o motivo no `vitest.config.mts` e no `takt-web-app.md` (ADR-0009: entrada, montagem e cena que só desenha): `app/root.tsx` (montagem da app; a lógica do `clientLoader` fica no `loadAppData`, testado), `app/routes.ts` (configuração das rotas), `app/routes/home.tsx` (montagem da página com os componentes testados; coberta pelo ponta a ponta), `app/simulation/simulation.worker.ts` (entrada do Worker; a cobertura v8 não conta código no Worker, vitest #4899), `app/simulation/create-browser-worker.ts` (uma linha com `new Worker`), `app/scene/plant-scene.tsx` (o `<Canvas>` e a câmera, só desenho). Mutação não se aplica (ADR-0009: motor e domínio da API).
- **Como rodar:** `pnpm nx test takt-web-app --coverage`, `pnpm nx lint takt-web-app`, `pnpm nx typecheck takt-web-app`, `pnpm nx build takt-web-app`, `pnpm nx e2e takt-web-app`; e `pnpm nx run-many -t lint typecheck test --skip-nx-cache` para o conjunto.

## Desvios do guia de estilo

Nenhum. Os três ajustes de lint (`export default` nos módulos de rota, `PascalCase` em componentes, regras de React) mudam o guia, na seção 9, no mesmo pull request; não são desvios.

## Registros novos propostos

Nenhum. Conferência do `writing-decision-records` para os "Em aberto" que este plano fecha:
- **ADR-0009, navegadores do Playwright:** decidido aqui (só Chromium); fácil de reverter, então não é registro; vai para o `workspace.md`.
- **ADR-0012, plugin do Nx com React Router 8:** respondido pela pesquisa (o plugin inferido serve; o gerador não); detalhe de implementação; vai para o `takt-web-app.md`.
- **ADR-0012, exclusões de cobertura do 3D:** decididas aqui (lista acima); a ADR-0009 já pede a lista revisada; vai para o `takt-web-app.md`.

## Cerimônia observada

- **Store Zustand no 1b:** a fatia vertical guarda só a planta, o idioma e uma execução; um `useState` bastaria. Fica porque o ADR-0012 (item 4) e o roteiro fixam as fatias e os sub-planos 4 e 5 as usam. Nota para a revisão do marco 2.

---

## Tarefa 1: o projeto da app, o lint e as fronteiras

**Arquivos:**
- Criar: `apps/takt-web-app/package.json` (nome `@takt/takt-web-app`, `private`, `type: module`, `nx.tags` `["type:app", "scope:web"]`, as dependências da app), `react-router.config.ts` (`ssr: false`, `appDirectory: 'app'`, sem `prerender`), `vite.config.mts` (`reactRouter()`, `tailwindcss()`, `worker: { format: 'es' }`), `vitest.config.mts`, `tsconfig.json`, `tsconfig.app.json` (`lib` com `dom`, `jsx: react-jsx`), `tsconfig.worker.json` (`lib` com `webworker`, só o arquivo do Worker), `tsconfig.spec.json`, `eslint.config.mjs`, `app/root.tsx`, `app/routes.ts`, `app/routes/home.tsx` (página vazia com um `<h1>`), `app/app.css` (`@import "tailwindcss";`), `app/lint-conformance.spec.ts`
- Modificar: `package.json` da raiz (ferramentas), `nx.json` (plugins `@nx/react/router-plugin` e `@nx/playwright/plugin`; `targetDefaults.e2e.dependsOn: ["build"]`), `tsconfig.json` da raiz (referência à app), `vitest.config.mts` da raiz (sem o `vite.config.mts` da app na lista de projetos), `.gitignore` (`build`, `.react-router`, `test-results`, `playwright-report`), `.prettierignore` (os mesmos), `libs/plant-schema/src/lint-conformance.spec.ts`, `commitlint.config.mjs` (só se o escopo `takt-web-app` não estiver lá; já está, pelo `workspace.md`)

**Interfaces:**
- Produz: os alvos `lint`, `typecheck`, `test`, `build` e (na T8) `e2e` da `takt-web-app`; o `vitest.config.mts` com dois projetos: `node` (`app/**/*.spec.{ts,tsx}` e `e2e/**/*.spec.ts`, sem `*.browser.spec.tsx`) e `browser` (`app/**/*.browser.spec.tsx`, Chromium pelo `@vitest/browser-playwright`, *headless*); cobertura v8 sobre `app/**/*.{ts,tsx}`, sem specs, com as exclusões do plano de testes e os limites de 90%.

- [x] **Passo 1: escrever os testes de conformidade que falham**

`apps/takt-web-app/app/lint-conformance.spec.ts`, no formato dos testes das libs (ESLint real, `disableTypeChecked`, `lintText` com `filePath` dentro de `apps/takt-web-app/app`, `describe` com 30 s):
- `accepts a component in PascalCase`: `export function RunPanel() { return null; }` em `results/run-panel.tsx` → sem mensagens.
- `accepts a default export in a route module`: `it.each` sobre `routes/home.tsx`, `root.tsx` e `routes.ts`, com `export default` → sem mensagens.
- `rejects a default export outside the route modules`: em `results/value.tsx` → `no-restricted-exports`, linha 1.
- `rejects a hook called conditionally`: `useState` dentro de um `if` num componente → `react-hooks/rules-of-hooks`.
- `rejects exporting a value next to a component`: `export const value = 1;` ao lado de um componente → `react-refresh/only-export-components`.
- `rejects dangerouslySetInnerHTML in the web app` → `no-restricted-syntax`.
- `rejects importing a test helper outside a spec` e `allows a spec to import a test helper`.
- `accepts the use-intl AppConfig augmentation`: `declare module 'use-intl' { interface AppConfig { Locale: string; Messages: object } }` em `i18n/app-config.ts` → sem mensagens.
- `accepts the browser globals in the web app`: `export const languages = navigator.languages;` em `.ts` → sem mensagens.

Em `libs/plant-schema/src/lint-conformance.spec.ts`: `rejects importing the web app in a shared library`: `import { x } from '@takt/takt-web-app';` → `@nx/enforce-module-boundaries`, linha 1.

- [x] **Passo 2: rodar e ver falhar** · `pnpm nx test plant-schema` e, depois de o projeto existir, `pnpm nx test takt-web-app` · Esperado: FALHA (sem projeto, sem configuração de React, sem a regra)

- [x] **Passo 3: criar o projeto e configurar o lint**

O projeto é escrito à mão, usando como referência os arquivos que o gerador `@nx/react:app --use-react-router` do 24.1.1 escreve, gerado fora do repositório (pesquisa, seção 3), com React Router 8.5.4 e `ssr: false`, sem `@react-router/serve` e `isbot`. O `eslint.config.mjs` da app estende a raiz e acrescenta, em `**/*.{ts,tsx}`: `eslint-plugin-react-hooks` (`recommended`, em `error`); `react-refresh/only-export-components` com `allowExportNames: ['clientLoader', 'HydrateFallback', 'ErrorBoundary', 'Layout']`; `no-restricted-syntax` com `noEnum` mais `JSXAttribute[name.name='dangerouslySetInnerHTML']`; fora dos specs, `@typescript-eslint/no-restricted-imports` proíbe importar `app/tests/` (o padrão das libs); `ignores` com `build`, `.react-router`, `test-results` e `playwright-report` (o ESLint não lê o `.gitignore`, e o build e os tipos gerados quebrariam as regras de nome e o `eqeqeq`); em `app/i18n/app-config.ts`, `naming-convention` aceita `PascalCase` em `typeProperty`, porque o `use-intl` exige os membros `Locale` e `Messages`; em `**/*.tsx`, `naming-convention` com `function` e `variable` aceitando também `PascalCase`; e `no-restricted-exports` desligado só em `app/root.tsx`, `app/routes.ts` e `app/routes/**`. A raiz não muda.

Verificações deste passo, cada uma com o resultado anotado no PR; se uma falhar, parar e perguntar:
1. `pnpm install` sem script de instalação novo e sem recusa da idade mínima.
2. A transformação do JSX nos testes funciona sem o `@vitejs/plugin-react`; senão, `oxc: { jsx: { runtime: 'automatic' } }` no `vitest.config.mts`, sem dependência nova.
3. A cobertura dos dois projetos do Vitest sai somada num relatório só, com o limite valendo sobre a soma (lacuna da pesquisa, seção 8).
4. O `@nx/enforce-module-boundaries` resolve `@takt/takt-web-app` no `lintText` do teste do esquema.
7. `pnpm nx lint takt-web-app` passa depois de `pnpm nx build takt-web-app` (as saídas ignoradas).
8. O `@nx/vitest` não infere um segundo alvo `test` do `vite.config.mts`, e o `typecheck` do plugin do React Router não conflita com o do `@nx/js/typescript`.
5. `pnpm nx build takt-web-app` gera `build/client/index.html`, e o *chunk* do Worker sai separado (na T5).
6. O `typecheck` roda o *typegen* do React Router antes do `tsc` (alvo inferido pelo plugin).

- [x] **Passo 4: rodar e ver passar** · `pnpm nx run-many -t lint typecheck test build --projects=takt-web-app,plant-schema` · Esperado: PASSA

**Diferenças na execução (16/12/2026):**
- **`tsconfig.worker.json`:** passa para a T5; sem o arquivo do Worker, o `include` fica vazio e o `tsc` falha (aprovado pelo usuário).
- **Verificação 6:** o plugin `@nx/react/router-plugin` 24.1.1 só infere `build` e `dev`; o `typecheck` é o do `@nx/js` (`tsc --build`). A app não usa o *typegen*: a rota lê os dados com `useLoaderData<typeof clientLoader>()`, documentado no `react-router` 8.5.4 para o modo *framework* (aprovado pelo usuário).
- **Verificação 4:** o `@nx/enforce-module-boundaries` não acusa `import ... from '@takt/takt-web-app'`: o Nx liga um nome de pacote a um projeto pelo `exports` ou `main` do `package.json`, e a app não tem nenhum dos dois (fato, no código do Nx 24.1.1); esse import também não resolve no `typecheck`. O teste usa o caminho relativo `../../../apps/takt-web-app/app/root.js`, o único que resolve e que a regra rejeita; o `takt-web-app.md` (T9) registra que a regra das tags só vale para a app se ela ganhar `exports` (aprovado pelo usuário).
- **Testes de nome:** o `disableTypeChecked` desliga o `@typescript-eslint/naming-convention`; os testes `accepts a component in PascalCase` e `accepts the use-intl AppConfig augmentation` religam a regra com as opções que o `calculateConfigForFile` dá para o arquivo (as opções do Takt não usam tipos). Os testes de conformidade das libs não testam a regra de nomes pelo mesmo motivo.
- **Ordem do TDD:** a configuração do ESLint da app foi escrita antes dos testes; ela foi tirada, os testes falharam (9 de 12; os 3 restantes valem pela raiz) e ela voltou (aprovado pelo usuário).
- **Título da página:** o `Layout` ganhou `<title>Takt</title>` (WCAG 2.4.2, nível A; o nome do produto não muda com o idioma), achado da revisão do código.
- **Cache do Vitest:** o `vitest.config.mts` usa a pasta `takt-web-app-vitest`, separada da do Vite, como cada config do motor tem a sua.
- **ESLint da raiz:** o `vitest.config.mts` da raiz não está em nenhum tsconfig, e o lint-staged falhou ao lintá-lo, pela primeira vez desde os *hooks*; o `projectService` da raiz ganhou `allowDefaultProject: ['vitest.config.mts']` (opção do *parser*, sem regra nova; aprovado pelo usuário).
- **`nx sync`:** acrescentou ao `tsconfig.app.json` as referências ao `tsconfig.lib.json` das duas libs.
- **Verificações 1 a 3, 5, 7 e 8:** passaram; o *chunk* do Worker da 5 fica para a T5. A 3 foi conferida com uma sonda temporária (um ramo coberto no Node e outro no Chromium deram 100% de ramos), apagada depois.

**Commit sugerido:** `feat(takt-web-app): create the web app with its lint rules` · arquivos: os acima

---

## Tarefa 2: a planta de exemplo exportada e validada ao carregar

**Arquivos:**
- Modificar: `libs/plant-schema/package.json` (`exports` ganha `"./examples/demo-line.json": "./examples/demo-line.json"`)
- Testar: `libs/plant-schema/src/demo-line-export.spec.ts`
- Criar: `apps/takt-web-app/app/plant/load-demo-plant.ts`
- Criar: `apps/takt-web-app/app/tests/helpers/catch-error.ts` (`catchError(fn: () => unknown): unknown`, como o das libs)
- Testar: `apps/takt-web-app/app/plant/load-demo-plant.spec.ts`, `apps/takt-web-app/app/tests/helpers/catch-error.spec.ts`

**Interfaces:**
- Produz: `loadDemoPlant(json: unknown): Plant` — devolve a planta validada pelo `validatePlant` do `@takt/plant-schema`; lança `Error` com a mensagem `Invalid demo plant: <códigos dos problemas, separados por vírgula>` (defeito do pacote, não erro esperado). O JSON entra por `import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' }`.

- [x] **Passo 1: escrever os testes que falham**
  - `exports the demo plant through its package path`: o `import` acima resolve e o `id` é o do arquivo.
  - `loads the demo plant when it is valid`: devolve a planta com 12 elementos e os cenários `base`, `m3_faster`, `with_failures`.
  - `throws with the issue codes when the demo plant is invalid`: Act `catchError(() => loadDemoPlant({}))`; Assert: a mensagem contém um código de problema do esquema.
  - `catch-error.spec.ts`: `returns what the function throws`; `throws when the function does not throw`.
- [x] **Passo 2: rodar e ver falhar** · `pnpm nx test plant-schema`, `pnpm nx test takt-web-app` · Esperado: FALHA (sem export, sem função)
- [x] **Passo 3: implementar** a entrada em `exports` e `loadDemoPlant`
- [x] **Passo 4: rodar e ver passar** · os mesmos comandos · Esperado: PASSA

**Diferenças na execução (17/12/2026):**
- **Erro da planta inválida:** o `Error` leva os problemas em `cause`, além da mensagem; o teste confere o `cause` (`{ path: ['id'], code: 'REQUIRED' }`), porque as regras de teste proíbem conferir mensagem. Sem `schemaVersion`, o esquema dá `INVALID_VALUE`, não `REQUIRED`.
- **`projectType` da app:** com `ssr: false`, o `@nx/react/router-plugin` marca o projeto como `library`, e o `@nx/enforce-module-boundaries` passou a acusar "biblioteca com build importando biblioteca sem build" no import do `@takt/plant-schema`; o `package.json` da app declara `"projectType": "application"`.
- **`tsconfig.spec.json` do esquema:** o `include` ganhou `examples/*.json`, para o `typecheck` aceitar o import do JSON pelo caminho do pacote (TS6307).

**Commit sugerido:** `feat(plant-schema): export the demo plant for the web app` e `feat(takt-web-app): validate the demo plant on load` · arquivos: os acima

---

## Tarefa 3: o idioma (RN-I18-001, UC-I18-001)

**Arquivos:**
- Criar: `app/i18n/locale.ts`, `app/i18n/messages/pt-BR.json`, `app/i18n/messages/en.json`, `app/i18n/messages.ts`, `app/i18n/app-config.ts`, `app/tests/helpers/message-audit.ts`
- Testar: `app/i18n/locale.spec.ts`, `app/i18n/messages.spec.ts`, `app/tests/helpers/message-audit.spec.ts`

(caminhos relativos a `apps/takt-web-app/`)

**Interfaces:**
- Produz:
  - `type Locale = 'pt-BR' | 'en'`; `LOCALE_STORAGE_KEY = 'takt.locale'`.
  - `interface LocaleStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }`.
  - `detectInitialLocale(languages: readonly string[]): Locale`.
  - `openLocaleStorage(getStorage: () => LocaleStorage): LocaleStorage | null` — `null` se `getStorage` lançar.
  - `readStoredLocale(storage: LocaleStorage | null): Locale | null` — `null` sem armazenamento, sem valor, com valor que não é `Locale` ou se `getItem` lançar.
  - `storeLocale(storage: LocaleStorage | null, locale: Locale): void` — engole a exceção do `setItem`.
  - `initialLocale(languages: readonly string[], storage: LocaleStorage | null): Locale` — o guardado, senão o do navegador.
  - `MESSAGES: Readonly<Record<Locale, Messages>>`, com `Messages` tirado do `pt-BR.json`; `app-config.ts` aumenta o `AppConfig` do `use-intl` (`Locale`, `Messages`), só com tipos.
  - Auxiliares de teste em `app/tests/helpers/message-audit.ts` (guia, seção 10): `messageKeys(messages: object): string[]` e `pluralsWithoutZeroCase(messages: object): string[]`.
- Namespaces das mensagens: `language`, `run`, `results`, `parts`, `error`.

- [x] **Passo 1: escrever os testes que falham** (`locale.spec.ts`, Node, TDD da RN-I18-001):
  - `RN-I18-001: opens in Portuguese for a Portuguese browser` (`['pt-BR']`, e `['pt-PT']` em outro caso do `it.each`) → `pt-BR`.
  - `RN-I18-001: opens in English for an English browser` (`['en-US']`, `['EN-gb']`) → `en`.
  - `RN-I18-001: opens in Portuguese for any other browser language` (`['es']`, `[]`) → `pt-BR`.
  - `RN-I18-001: takes the first supported language in the browser order` (`['es', 'en-GB', 'pt']`) → `en`.
  - `RN-I18-001: the stored choice wins over the browser language` (guardado `en`, navegador `pt-BR`) → `en`.
  - `RN-I18-001: ignores a stored value that is not a language` (`fr`, `''`, `{"a":1}`) → idioma do navegador.
  - `UC-I18-001: a blocked storage opens in the browser language` (`openLocaleStorage` com getter que lança → `null`; `initialLocale(['en'], null)` → `en`).
  - `UC-I18-001: a storage that refuses to read opens in the browser language` (`getItem` lança).
  - `UC-I18-001: a storage that refuses to write keeps the page working` (`storeLocale` com `setItem` que lança não lança).
  - `RN-I18-001: stores the chosen language` (`storeLocale` grava `en` em `takt.locale`).
  
  `messages.spec.ts`: `both languages have the same message keys`; `every plural message has a =0 case` (nos dois idiomas, pelo `pluralsWithoutZeroCase`).
  
  `message-audit.spec.ts`: `lists nested message keys with their path`; `finds a plural message without a =0 case`; `accepts a plural message with a =0 case`. O `pluralsWithoutZeroCase` procura o padrão `, plural,` e o caso `=0 {` no texto da mensagem, sem dependência nova.

- [x] **Passo 2: rodar e ver falhar** · `pnpm nx test takt-web-app` · Esperado: FALHA (sem módulos)
- [x] **Passo 3: implementar** as funções e as mensagens (só as chaves que as tarefas 3 a 7 usam). O idioma principal sai da etiqueta BCP 47 pelo trecho antes do primeiro `-`, em minúsculas.
- [x] **Passo 4: rodar e ver passar** · `pnpm nx test takt-web-app` · Esperado: PASSA

**Diferenças na execução (17/12/2026):**
- **`app-config.ts` passa para a T4:** enquanto nenhum arquivo da app importa o `use-intl`, o `tsc` recusa o aumento do `AppConfig` (TS2664), mesmo resolvendo o pacote; com um arquivo que importa o `use-intl`, o erro some (conferido com um arquivo temporário). A T4 importa o `IntlProvider` e cria o `app-config.ts`.
- **`tsconfig.app.json`:** o `include` ganhou `app/**/*.json`, para o `typecheck` aceitar o import das mensagens (TS6307).
- **Mensagens:** só `language.label` nesta tarefa; cada tarefa acrescenta as chaves que usa, junto com os testes que fixam os textos (os da T6 fixam "IC 95%" e "k de N replicações").
- **`readStoredLocale`** fica interno ao `locale.ts`: nenhuma tarefa o consome fora dele.
- **Testes:** a mais, `RN-I18-001: opens in the browser language when nothing is stored` e `UC-I18-001: opens the storage the browser gives`; o caso do armazenamento bloqueado virou dois testes de um Act cada (`a blocked storage opens as no storage` e `with no storage, opens in the browser language`). O armazenamento falso é o auxiliar `app/tests/helpers/make-locale-storage.ts` (`makeLocaleStorage(entries)`), com spec, que a T4 reusa.

**Commit sugerido:** `feat(takt-web-app): open in the browser language and keep the choice` · arquivos: os acima

---

## Tarefa 4: o store e a raiz da app

**Arquivos:**
- Criar: `app/store/app-store.ts`, `app/store/app-store-context.ts` (contexto e Hooks), `app/store/app-store-provider.tsx` (componente), `app/load-app-data.ts`, `app/i18n/choose-locale.ts`, `app/i18n/language-select.tsx`, `app/i18n/use-document-language.ts`
- Modificar: `app/root.tsx` (`clientLoader`, `Layout`, `App`, `HydrateFallback`, `ErrorBoundary`)
- Criar: `app/errors/unexpected-error-page.tsx`
- Testar: `app/store/app-store.spec.ts`, `app/load-app-data.spec.ts`, `app/i18n/choose-locale.spec.ts`, `app/i18n/language-select.browser.spec.tsx`, `app/errors/unexpected-error-page.browser.spec.tsx`

**Interfaces:**
- Consome: `Locale`, `LocaleStorage`, `initialLocale`, `storeLocale`, `openLocaleStorage` (T3); `loadDemoPlant` (T2).
- Produz:
  - `type RunState = { status: 'idle' } | { status: 'running' } | { status: 'done'; result: RunResult } | { status: 'failed' }`.
  - `interface AppState { plant: Plant; locale: Locale; run: RunState; localeChosen: (locale: Locale) => void; runStarted: () => void; runFinished: (result: RunResult) => void; runFailed: () => void }` (ações como propriedades de função, por causa do `unbound-method`).
  - `createAppStore(initial: { plant: Plant; locale: Locale }): AppStore` (`StoreApi<AppState>` do `zustand/vanilla`).
  - `AppStoreProvider({ store, children })` em `app-store-provider.tsx`; em `app-store-context.ts`, `useAppStore<T>(selector: (state: AppState) => T): T` e `useAppStoreApi(): AppStore` (o store, para `chooseLocale` e `runScenario`), separados do componente por causa do `only-export-components`.
  - `chooseLocale(store: AppStore, storage: LocaleStorage | null, locale: Locale): void` — muda o store e guarda.
  - `loadAppData(languages: readonly string[], getStorage: () => LocaleStorage, demoJson: unknown): { locale: Locale; plant: Plant; storage: LocaleStorage | null }` — abre o armazenamento, escolhe o idioma inicial e valida a planta. O `clientLoader` da raiz só o chama com `navigator.languages`, `() => localStorage` e o JSON da planta.
  - `LanguageSelect({ storage }: { storage: LocaleStorage | null }): JSX.Element` — `<select>` com rótulo acessível e as opções "Português" e "English", lê o idioma do store e chama `chooseLocale(useAppStoreApi(), storage, locale)`. Os testes passam um armazenamento falso, nunca o `localStorage` real.
  - `useDocumentLanguage(locale: Locale): void` — Effect que põe `lang` no `<html>` (sincroniza com algo de fora do React, P2).
  - `UnexpectedErrorPage(): JSX.Element` — texto genérico nos dois idiomas, sem depender do `IntlProvider` (a raiz pode falhar antes dele).

- [x] **Passo 1: escrever os testes que falham**
  - `app-store.spec.ts`: `starts idle with the given plant and language`; `runStarted marks the run as running`; `runFinished keeps the result`; `runFailed marks the run as failed`; `UC-I18-001: choosing a language keeps the run` (Arrange: store com execução terminada; Act: `localeChosen('en')`; Assert: `run` igual ao de antes e `locale` `en`).
  - `choose-locale.spec.ts`: `RN-I18-001: choosing a language changes it and stores it`.
  - `load-app-data.spec.ts`: `RN-I18-001: loads the stored language and the demo plant`; `UC-I18-001: a blocked storage loads the browser language with no storage`.
  - `language-select.browser.spec.tsx` (store da fábrica e `IntlProvider`): `UC-I18-001: choosing English shows the interface in English` (Act: escolher "English" no `select` pelo rótulo; Assert: o rótulo do seletor em inglês); `UC-I18-001: choosing a language sets the document language` (o `lang` do `<html>` vira `en`); `UC-I18-001: the language select works from the keyboard`.
  - `unexpected-error-page.browser.spec.tsx`: `UC-SIM-005: an unexpected error shows a message in both languages, with no message key`.
- [x] **Passo 2: rodar e ver falhar** · `pnpm nx test takt-web-app` · Esperado: FALHA
- [x] **Passo 3: implementar.** O `App` cria o store uma vez com os dados do `clientLoader` (o `storage` vai para o `LanguageSelect` pela página) e envolve a página no `AppStoreProvider` e no `IntlProvider` (`locale`, `MESSAGES[locale]`, `timeZone: 'UTC'`); `useDocumentLanguage` liga o `lang`. O `Layout` escreve `<html lang="pt-BR">`, que o Effect corrige no cliente. O `HydrateFallback` é um `<main aria-busy="true">` sem texto. O `ErrorBoundary` mostra a `UnexpectedErrorPage`.
- [x] **Passo 4: rodar e ver passar** · `pnpm nx test takt-web-app` · Esperado: PASSA

**Diferenças na execução (17/12/2026):**
- **`app/app-providers.tsx` no lugar de `app-store-provider.tsx`:** `AppProviders({ store, children })` entrega o store pelo contexto e envolve a árvore no `IntlProvider` (`locale`, `MESSAGES[locale]`, `timeZone: 'UTC'`) com o `useDocumentLanguage`. Assim os testes do `LanguageSelect` exercitam essa ligação, e o `root.tsx`, fora da cobertura, só cria o store e monta. O `AppStoreContext` fica em `app-store-context.ts`, com os Hooks.
- **Lint:** em `**/*.ts`, `naming-convention` aceita `PascalCase` em constante global terminada em `Context`, porque o contexto é usado como componente (`<AppStoreContext value={store}>`); testes `accepts a React context in PascalCase`, `accepts a camelCase constant that ends in Context` e `rejects a PascalCase constant that is not a context` (aprovado pelo usuário em 17/12/2026). O guia ganha a linha na T9.
- **`app-config.ts`** entra aqui (adiado da T3), e `isLocale` passa a ser exportado, para o `LanguageSelect` conferir o valor do `<select>`.
- **Auxiliares de teste:** `DEMO_RUN_RESULT` (`app/tests/helpers/demo-run-result.ts`, a execução real do cenário `base`, cerca de 1,1 s no Node) e `makeAppStore(initial)` (store novo com a planta de exemplo em português), cada um com spec.
- **Cobertura:** 98,8% de linhas e 92,9% de ramos; os dois ramos descobertos são guardas de defeito (valor do `<select>` que não é idioma; Hook fora do `AppProviders`).
- **Falha não explicada:** na primeira rodada, os três testes do `LanguageSelect` falharam sem mensagem visível; nas seguintes, inclusive com o cache do Vitest apagado e três vezes pelo Nx, passaram. Palpite: recarga do Vite ao otimizar pela primeira vez o `use-intl` e o `zustand` no modo navegador. Se aparecer no CI, a correção é `optimizeDeps.include`.

**Commit sugerido:** `feat(takt-web-app): add the app store and the root route` · arquivos: os acima

---

## Tarefa 5: o Worker que roda o motor

**Arquivos:**
- Criar: `app/simulation/simulation-messages.ts`, `app/simulation/simulation-handler.ts`, `app/simulation/simulation.worker.ts`, `app/simulation/simulation-client.ts`, `app/simulation/create-browser-worker.ts`, `app/simulation/run-scenario.ts`
- Testar: `app/simulation/simulation-messages.spec.ts`, `app/simulation/simulation-handler.spec.ts`, `app/simulation/simulation-client.spec.ts`, `app/simulation/run-scenario.spec.ts`

**Interfaces:**
- Consome: `AppStore`, ações `runStarted`, `runFinished`, `runFailed` (T4).
- Produz (o sub-plano 2 engrossa, mantendo os nomes):
  - `interface RunRequest { type: 'run'; plant: Plant; scenarioId: string }`; `type SimulationRequest = RunRequest`.
  - `type SimulationResponse = { type: 'result'; result: RunResult } | { type: 'unexpectedError' }`.
  - `isSimulationRequest(data: unknown): data is SimulationRequest` e `isSimulationResponse(data: unknown): data is SimulationResponse` — conferem o objeto, o `type` e o campo de topo (`plant` e `scenarioId` do pedido; `result` objeto na resposta `result`).
  - `handleSimulationMessage(data: unknown, post: (response: SimulationResponse) => void): void` — roda `run(plant, scenarioId, { recordLog: false })`; qualquer exceção, ou pedido fora do formato, vira `{ type: 'unexpectedError' }`.
  - `interface SimulationWorker { postMessage(request: SimulationRequest): void; onmessage: ((event: MessageEvent<unknown>) => void) | null; onerror: ((event: ErrorEvent) => void) | null }`.
  - `interface SimulationClient { run(plant: Plant, scenarioId: string): Promise<RunResult> }`; `createSimulationClient(createWorker: () => SimulationWorker): SimulationClient` — cria o Worker no primeiro `run`; rejeita com `Error('Unexpected simulation failure')` na resposta `unexpectedError`, na mensagem fora do formato e no `error` do Worker; no `error`, descarta o Worker, e o próximo `run` cria outro.
  - `runScenario(store: AppStore, client: SimulationClient, scenarioId: string): Promise<void>` — não faz nada se já está rodando; senão `runStarted`, depois `runFinished` ou `runFailed`.
  - `simulation.worker.ts`: `self.onmessage = (event) => { handleSimulationMessage(event.data, (response) => { self.postMessage(response); }); }`. `create-browser-worker.ts`: `createBrowserWorker(): SimulationWorker` com `new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' })`.

- [x] **Passo 1: escrever os testes que falham** (Node; Worker falso com `postMessage` que guarda o pedido e permite disparar `onmessage` e `onerror`)
  - `simulation-messages.spec.ts`: `accepts a run request`; `rejects a request without a plant`; `accepts a result response`; `rejects a worker message that is not a simulation response` (`null`, `{}`, `{ type: 'result' }` sem `result`, `{ type: 'other' }`).
  - `simulation-handler.spec.ts`: `answers a run request with the run result` (planta de exemplo, `base`; o `scenarioId` do resultado é `base` e há 30 replicações); `answers with unexpectedError when the run throws` (cenário `missing`); `answers an unknown request with unexpectedError`.
  - `simulation-client.spec.ts`: `resolves with the result the worker sends`; `rejects when the worker sends unexpectedError`; `rejects when the worker sends a malformed message`; `rejects when the worker fails to load` (`onerror`); `creates the worker once for two runs`; `creates a new worker after the worker fails`.
  - `run-scenario.spec.ts`: `marks the run as done with the result`; `marks the run as failed when the client rejects`; `does not start a second run while one is running`; `UC-SIM-005: runs again after a failed run`.
- [x] **Passo 2: rodar e ver falhar** · `pnpm nx test takt-web-app` · Esperado: FALHA
- [x] **Passo 3: implementar.** O `tsconfig.worker.json` cobre `simulation.worker.ts` com `lib` `webworker`; o resto da app não vê os tipos do Worker.
- [x] **Passo 4: rodar e ver passar** · `pnpm nx test takt-web-app` e `pnpm nx build takt-web-app` (o *chunk* do Worker sai separado em `build/client/assets`) · Esperado: PASSA

**Diferenças na execução (17/12/2026):**
- Arquivos além da lista: `tsconfig.worker.json` (passo 3), com a referência no `tsconfig.json`; as duas exclusões de cobertura do Worker no `vitest.config.mts` ("Metas" do plano de testes).
- Testes a mais: `sends the plant and the scenario to the worker` (nada mais conferia o pedido que vai ao Worker); `runs the scenario on the plant of the store`; `accepts an unexpectedError response`; `rejects a request without a plant` virou a tabela `rejects a request that is not a run request` (sem `plant`, `plant` nulo, `scenarioId` não texto, outro `type`, `null`); a tabela das respostas ganhou `{ type: 'result', result: null }`.
- As falhas do cliente conferem `rejects.toBeInstanceOf(Error)`, sem o texto da mensagem (regra dos testes: nunca conferir a mensagem).
- O Worker falso são duas fábricas locais no `simulation-client.spec.ts` (`makeAnsweringWorker`, `makeFailingWorker`), que respondem dentro do `postMessage`; não foi para `tests/helpers` porque só esse arquivo o usa.
- O vermelho do passo 2 foi visto duas vezes: módulo inexistente e, com os módulos só com a assinatura, falha de comportamento (os testes de recusa passam com o esboço que sempre recusa, como esperado).
- O passo 4 não pôde ver o *chunk* do Worker no `pnpm nx build takt-web-app`: nada importa o `createBrowserWorker` até a T7, e o Vite não chega nele. Conferido por um build de sonda com a API do Vite e o `create-browser-worker.ts` como entrada (fora do repositório, apagado depois): sai `assets/simulation.worker-*.js` (47 KB, com o motor), separado, sem `blob:`. A conferência no build real fica para a T7 e o ponta a ponta da T8.
- Cobertura da app: 99,1% das linhas e 95,9% dos ramos.

**Commit sugerido:** `feat(takt-web-app): run the engine in a web worker` · arquivos: os acima

---

## Tarefa 6: o painel do resultado (RN-SIM-003, RN-SIM-012)

**Arquivos:**
- Criar: `app/results/run-panel.tsx`, `app/results/indicator-value.tsx`, `app/results/final-part-counts.ts`, `app/results/final-part-count-list.tsx`
- Testar: `app/results/indicator-value.browser.spec.tsx`, `app/results/run-panel.browser.spec.tsx`, `app/results/final-part-counts.spec.ts`, `app/results/final-part-count-list.browser.spec.tsx`

**Interfaces:**
- Consome: `useAppStore`, `runScenario`, `SimulationClient` (T4, T5).
- Produz:
  - `RunPanel({ client }: { client: SimulationClient }): JSX.Element` — botão "Rodar" (desabilitado e `aria-busy` durante a execução), a situação, e com o resultado: o modo e a pergunta (RN-SIM-012), a vazão (peças/h) e o WIP médio (peças), e a lista de peças.
  - `IndicatorValue({ label, unit, estimate, replicationCount }: { label: string; unit: string; estimate: Estimate; replicationCount: number }): JSX.Element` — a média como texto formatado pelo `useFormatter` (uma casa decimal) dentro de `<data value={String(mean)}>`; o intervalo `mean ± halfWidth`; "k de N replicações" quando `count < replicationCount`; "sem valor" quando `mean` é nulo.
  - `finalPartCounts(plant: Plant, finalState: FinalState): readonly { elementId: string; partCount: number }[]` — na ordem da planta, só fonte, estação, buffer e esteira.
  - `FinalPartCountList({ counts })` — lista com título "Peças na linha no fim da primeira replicação", uma linha por elemento (`id` e a contagem pelo plural com `=0`).

- [x] **Passo 1: escrever os testes que falham** (componentes com resultado e `Estimate` montados à mão; TDD da RN-SIM-003 e da RN-SIM-012)
  - `indicator-value.browser.spec.tsx`: `RN-SIM-003: shows the mean and the 95% interval` (`{ mean: 102.43, halfWidth: 1.5, count: 30 }` em português → "102,4" e "IC 95%: 100,9 a 103,9"); `RN-SIM-003: shows only the mean without a half width` (`halfWidth: null`); `RN-SIM-003: says how many replications have a value` (`count: 28` de 30 → "28 de 30 replicações"); `RN-SIM-003: shows no value when no replication has one` (`mean: null`); `UC-I18-001: formats the number in the interface language` (em inglês → "102.4"); `RN-SIM-001: exposes the exact mean as machine-readable data` (o `value` do `<data>` é `"102.43"`).
  - `run-panel.browser.spec.tsx`: `RN-SIM-012: the result shows its mode and the question it answers` (`it.each` sobre os três modos; turno → "Modo turno: desempenho deste turno, incluindo o enchimento da linha."); `UC-SIM-005: running disables the run button`; `UC-SIM-005: a failed run shows the generic message`; `UC-SIM-005: after a failed run the run button is enabled again`; `UC-SIM-005: the run button works from the keyboard` (foco no botão e Enter chama o cliente falso).
  - `final-part-counts.spec.ts`: `counts the parts each element holds at the end`; `leaves out the sink and the scrap`; `lists an element without parts with zero`.
  - `final-part-count-list.browser.spec.tsx`: `shows "nenhuma peça" for an element without parts`.
- [x] **Passo 2: rodar e ver falhar** · `pnpm nx test takt-web-app` · Esperado: FALHA
- [x] **Passo 3: implementar** os componentes e as mensagens. A pergunta vem de um ICU `select` sobre `RunResult.mode`, com os três modos: turno, do exemplo da RN-SIM-012 ("Modo turno: desempenho deste turno, incluindo o enchimento da linha." / "Shift mode: performance of this shift, including filling the line."); regime estável, do PDR-0020 ("Modo regime estável: a capacidade de longo prazo da linha." / "Steady-state mode: the long-run capacity of the line."); continuar, do exemplo da RN-SIM-011 ("Modo continuar: um turno que já começa com peças." / "Continue mode: a shift that starts with parts in the line."). O sub-plano 4 revê os textos com a explicação de cada modo.
- [x] **Passo 4: rodar e ver passar** · `pnpm nx test takt-web-app --coverage` · Esperado: PASSA

**Diferenças na execução (17/12/2026):**
- Testes a mais: `UC-SIM-005: the result shows the throughput, the average WIP and the parts in the line` (nenhum teste da lista conferia que o painel mostra os dois indicadores e a lista); `shows how many parts an element holds` (o plural fora do `=0`). `leaves out the sink and the scrap` virou `leaves out the sink and the scrap, in plant order`: confere a lista inteira, então prova também a ordem.
- `UC-SIM-005: after a failed run the run button is enabled again`: o Act é renderizar com o store já em falha. Clicar com um cliente que rejeita seria vazio, porque o botão já está habilitado antes do clique.
- O `IndicatorValue` renderiza `<div>` com `<dt>` e `<dd>`, para ir dentro de um `<dl>`. O intervalo e o "k de N" vão entre parênteses, separados por "; ", como no exemplo da RN-SIM-003; sem valor, "sem valor (0 de 30 replicações)".
- Revisão (aprovada em 17/12/2026): o botão "Rodar" usa `aria-disabled` no lugar de `disabled`. Com `disabled`, o foco caía no `<body>` depois do Enter (conferido no Chromium); a segunda execução continua barrada pela guarda do `runScenario`. A área de situação diz "Simulação concluída." ao terminar. Os testes do botão conferem `aria-disabled`; entraram `the run button keeps the focus while running`, `a finished run says so` e `pressing the run button while running starts no second run`. Este último usa o teclado, porque o Playwright não clica num elemento com `aria-disabled`, e passa também com `disabled`: protege a guarda, agora que o botão não bloqueia mais.
- O tipo `PartCount` é exportado do `final-part-counts.ts` (o plano tinha a forma solta).
- Textos que o plano não fixava, do autor, revistos no sub-plano 4: "Rodar"; "Rodando a simulação…" e "Simulação concluída.", num `<p role="status">` sempre presente; "A simulação parou por um erro inesperado. Tente de novo.", num `role="alert"`; "Vazão" em "peças/h" e "WIP médio" em "peças" (glossário e exemplo da RN-SIM-011); "sem valor". O cenário `base` é uma constante do painel.
- Fato achado: no modo navegador do Vitest 5, o `toHaveTextContent` compara o texto inteiro, por igualdade; o regex vira texto. Para trecho ou regex, o `toMatchTextContent`.
- O vermelho do passo 2 foi visto com os módulos só com a assinatura: os 19 testes falharam por comportamento.
- Cobertura da app: 99,3% das linhas e 97,0% dos ramos. O ramo descoberto no painel é a guarda do resultado sem replicações (o motor dá de 5 a 100, RN-SIM-003).

**Commit sugerido:** `feat(takt-web-app): show the run result with its interval and mode` · arquivos: os acima

---

## Tarefa 7: as caixas 3D e a página

**Arquivos:**
- Criar: `app/scene/box-position.ts`, `app/scene/plant-boxes.tsx`, `app/scene/plant-scene.tsx`
- Modificar: `app/routes/home.tsx` (título, `LanguageSelect`, `PlantScene`, `RunPanel` com `createSimulationClient(createBrowserWorker)` criado uma vez)
- Testar: `app/scene/box-position.spec.ts`, `app/scene/plant-boxes.spec.tsx` (Node, test-renderer)

**Interfaces:**
- Produz: `boxPosition(element: PlantElement): readonly [number, number, number]` — centro das células do elemento: `[pos[0] + size[0] / 2, 0.5, pos[1] + size[1] / 2]`, sem rotação (a rotação e a grade testadas são da RN-EDT-001, no sub-plano 3); `PlantBoxes({ plant }: { plant: Plant })` — um `<mesh>` com `boxGeometry` por elemento, `name` igual ao `id`; `PlantScene({ plant })` — `<Canvas>` com câmera fixa sobre o centro da grade (`cols / 2`, `rows / 2`) e luz ambiente. A cena desenha só a planta; nada por quadro. As malhas soltas são o substituto temporário do roteiro ("caixas simples"); o `InstancedMesh` por tipo do ADR-0012 (item 3) chega no sub-plano 3.

- [x] **Passo 1: escrever os testes que falham**
  - `box-position.spec.ts`: `places a one-cell element at the center of its cell` (`pos [2, 4]`, `size [1, 1]` → `[2.5, 0.5, 4.5]`); `places a larger element at the center of its cells`.
  - `plant-boxes.spec.tsx`: `draws one box per element` (12 malhas para a planta de exemplo, com os `id`s); `places each box on its grid cell` (a posição da malha `m1` é a do `boxPosition`).
- [x] **Passo 2: rodar e ver falhar** · `pnpm nx test takt-web-app` · Esperado: FALHA
- [x] **Passo 3: implementar** a função, os componentes e a página. O `<Canvas>` fica na rota `home`, não no módulo da raiz, porque a raiz é renderizada no build (pesquisa, seção 3).
- [x] **Passo 4: rodar e ver passar** · `pnpm nx test takt-web-app --coverage` e `pnpm nx build takt-web-app` · Esperado: PASSA

**Diferenças na execução (17/12/2026):**
- O `storage` saiu dos dados da raiz (decisão do usuário em 17/12/2026, entre três saídas). O `useRouteLoaderData` tipa os dados como serializados, e os métodos do `storage` viravam `undefined`, a menos que o `clientLoader` declarasse um parâmetro `ClientLoaderFunctionArgs` sem uso, que o lint recusa. A página abre o armazenamento ela mesma, uma vez, com o `openLocaleStorage(() => localStorage)`; o `loadAppData` (T4) devolve só o idioma e a planta, e o teste dele mudou junto. As saídas recusadas: os tipos gerados do React Router (`react-router typegen`, configuração no Nx e no CI; para quando houver rotas com parâmetros) e uma exceção de lint no `root.tsx`.
- `boxPosition` recebe `{ pos, size }` com tuplas `readonly`, e não o `PlantElement`: só precisa da geometria, e os testes passam a posição sem montar um elemento.
- A cena tem também uma luz direcional (só a ambiente deixava as caixas sem faces visíveis). As caixas ocupam 90% das células, para que os vizinhos não se colem.
- O `plant-scene.tsx` entrou nas exclusões de cobertura do `vitest.config.mts`, como o plano de testes lista.
- A conferência adiada da T5 fechou: o `pnpm nx build takt-web-app` gera `build/client/assets/simulation.worker-*.js` (47 KB), separado.
- Conferência manual no build (`vite preview` e Chromium): a página abre em português, roda "Atual" no Worker e mostra o resultado, sem erro no console. As caixas aparecem pequenas no centro da cena; o enquadramento fica para o sub-plano 3.
- Os testes da cena imprimem avisos de depreciação do `three` (`require("three")` e `THREE.Clock`), vindos do test-renderer e do R3F, não do código da app.
- Cobertura da app: 99,4% das linhas e 97,1% dos ramos.

**Commit sugerido:** `feat(takt-web-app): draw a box per element of the demo plant` · arquivos: os acima

---

## Tarefa 8: o ponta a ponta no build e o CI

**Arquivos:**
- Criar: `apps/takt-web-app/playwright.config.ts` (`testDir: 'e2e'`, `testMatch: '**/*.e2e.ts'`, projeto `chromium` só; `webServer` com `pnpm exec vite preview --outDir build/client --port 4300 --strictPort` na pasta da app; `baseURL` `http://localhost:4300`), `e2e/expected-demo-run.ts`, `e2e/expected-demo-run.spec.ts`, `e2e/language.e2e.ts`, `e2e/demo-run.e2e.ts`, `e2e/webgl.e2e.ts`
- Modificar: `.github/workflows/ci.yml` (job `checks`: `pnpm exec playwright install --with-deps --only-shell chromium` antes dos testes; `pnpm nx run-many -t e2e` depois dos testes) e `.github/workflows/nightly.yml` (o mesmo `playwright install` antes do `run-many -t test --coverage`, que passa a incluir os testes de componente da app)

**Interfaces:**
- Consome: a página da T7.
- Produz: `EXPECTED_DEMO_RUN = { engineVersion: '0.4.0', throughputPerHourMean: <número>, wipAverageMean: <número> }`, com os números tirados da primeira execução do teste no Node, como o *golden run* do motor; uma versão nova do motor faz o teste falhar e pede atualizar o arquivo.

- [x] **Passo 1: escrever os testes que falham**
  - `expected-demo-run.spec.ts` (Node): `RN-SIM-001: the demo plant runs to the pinned indicators in Node` — `run(demo, 'base', { recordLog: false })` dá exatamente `EXPECTED_DEMO_RUN` (versão e as duas médias, comparadas com `toBe`).
  - `demo-run.e2e.ts`: `RN-SIM-001: the production build runs the demo plant to the same indicators as Node` — Act: clicar em "Rodar"; Assert: o `value` do `<data>` da vazão e do WIP, convertidos por `Number`, são `EXPECTED_DEMO_RUN` (a conversão de texto para número do JavaScript é exata nos dois sentidos).
  - `language.e2e.ts` (contexto com `locale: 'en-GB'`): `UC-I18-001: opens in the browser language` (texto em inglês); `UC-I18-001: switches the language without reloading` (Arrange: abrir e rodar; Act: escolher "Português"; Assert: o texto em português e o resultado ainda na tela); `UC-I18-001: opens in the chosen language on the next visit` (Arrange: abrir e escolher "Português"; Act: recarregar; Assert: português).
  - `webgl.e2e.ts`: `the CI browser has WebGL2` (um `canvas` da página dá contexto `webgl2`).
- [x] **Passo 2: rodar e ver falhar** · `pnpm nx e2e takt-web-app` · Esperado: FALHA (constantes vazias, sem configuração)
- [x] **Passo 3: configurar** o Playwright, preencher `EXPECTED_DEMO_RUN` com a saída do Node e mudar o CI. Se o `vite preview` com o plugin do React Router não servir o `build/client`, parar e perguntar (a pesquisa não conferiu).
- [x] **Passo 4: rodar e ver passar** · `pnpm nx e2e takt-web-app` e `pnpm nx run-many -t lint typecheck test --skip-nx-cache` · Esperado: PASSA

**Diferenças na execução (18/12/2026):**
- O e2e compara o atributo `value` do `<data>` com `String(EXPECTED_DEMO_RUN...)` (`toHaveAttribute`), e não o `Number` do texto: equivalente, porque a conversão entre texto e número do JavaScript é exata nos dois sentidos, e a mensagem de falha mostra os dois valores.
- O `playwright.config.ts` tem `outputDir: 'test-output/playwright'` (a pasta de saídas de teste que o repositório já ignora) e entrou no `include` do `tsconfig.spec.json`, para o lint e o typecheck o alcançarem.
- A comparação foi provada: com a vazão esperada trocada por 0 só no arquivo de dados do teste, o e2e falhou mostrando "62.27916666666667"; o valor certo voltou em seguida.
- O `describe` do `simulation-handler.spec.ts` (T5) e o do `expected-demo-run.spec.ts` ganharam `{ timeout: 30_000 }`, como os testes do motor (decisão do usuário em 18/12/2026). Os dois rodam o motor inteiro: sozinhos levam cerca de 0,7 s, mas o teste da T5 passou dos 5 s padrão no `run-many` com os três projetos em paralelo.
- Estimativa: o CI instala só o `chromium-headless-shell` (`--only-shell`), e os testes de componente e o e2e devem usá-lo por rodarem sem janela. Não dá para conferir aqui, onde os dois binários existem; o CI do PR confirma.
- As esperas pelo fim da simulação no e2e são de 20 s, abaixo dos 30 s que o Playwright dá ao teste inteiro; no teste da troca de idioma, a espera do Arrange é um `waitFor`, sem asserção.
- Cobertura da app sem mudança: 99,4% das linhas e 97,1% dos ramos; o e2e passa 5 de 5.

**Commit sugerido:** `test(takt-web-app): prove the bundled engine matches Node end to end` e `ci: run the web app tests in Chromium` · arquivos: os acima

---

## Tarefa 9: documentos vivos e fechamento

**Arquivos:**
- Criar: `docs/architecture/takt-web-app.md` (como a app funciona hoje: pastas, rota raiz e `clientLoader`, store, Worker e mensagens, idioma, testes nos dois projetos, exclusões de cobertura com o motivo, o "Em aberto" do ADR-0012 sobre o plugin do Nx respondido pela pesquisa, a lacuna do WebGL2 do sub-plano 3)
- Modificar: `docs/architecture/code-style.md` (seção 9: as convenções P1 a P18 da pesquisa, com a verificação de cada uma; seção 4 e a tabela de lint: `PascalCase` em componentes e `export default` nos módulos de rota), `.claude/rules/web.md` (resumo das mesmas regras), `docs/architecture/workspace.md` (a app na tabela de projetos; o lint da app; o Vitest em modo navegador; o Playwright no CI e no noturno só com Chromium, fechando o "Em aberto" do ADR-0009; as novas ferramentas), `CLAUDE.md` (projetos e o comando `pnpm nx e2e takt-web-app`), `docs/product/glossary.md` ("Cena 3D" → `scene`), `docs/architecture/plant-schema.md` (o caminho `./examples/demo-line.json`, quem o usa e o teste `demo-line-export.spec.ts`), `docs/plans/2026-11-03-workspace-nx.md` não muda (histórico); `docs/plans/2026-12-16-roteiro-marco-2.md` (1a "Concluído", 1b "Concluído"; notas: a reprodução das contagens saiu do 1b para o 5, o painel mostra dois indicadores, e o teste "a app não importa a `takt-core-api`" espera a segunda app, no marco 4), `docs/plans/README.md` (status deste plano), `docs/product/references.md` (fontes novas: React Router SPA mode, `vitest-browser-react`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, se ainda não estiverem)
- Testar: `pnpm exec prettier --check .`

- [x] **Passo 1:** escrever e atualizar os documentos; o status deste plano vira "Concluído" no cabeçalho e no índice.
- [x] **Passo 2:** `pnpm exec prettier --check .` e `pnpm nx run-many -t lint typecheck test --skip-nx-cache` · Esperado: PASSA

**Diferenças na execução (18/12/2026):**
- Arquivos além da lista: `.claude/rules/tests.md` (a seção 10 do guia ganhou os arquivos de teste da app) e `docs/architecture/README.md` (o índice aponta para o `takt-web-app.md`). O guia ganhou também um item da app web no checklist de revisão (seção 11).
- Seção 9 do guia, onde o texto difere da pesquisa:
  - P1: o `<StrictMode>` vem da entrada padrão do cliente do `@react-router/dev` 8.5.4 (conferido no pacote); a app não tem `entry.client.tsx` próprio.
  - P15: cita o `vitest-browser-react` e o `userEvent` de `vitest/browser`. Fica sem o `eslint-plugin-testing-library`, que não foi instalado.
  - P16 e P17: ganharam o que as revisões das tarefas 6 e 8 aprovaram: no ponta a ponta, uma espera no Arrange é `waitFor`; um botão ocupado usa `aria-disabled`.
- `references.md`: o React Router *SPA mode* já estava. Entraram a página do `eslint-plugin-react-hooks` no react.dev e o README do `eslint-plugin-react-refresh`, ambos citados na nota de convenções. O `vitest-browser-react` ficou na linha da página *Browser Mode* do Vitest, que é a fonte citada na nota.
- O glossário mantém "Alerta de estado" como "a definir": é do sub-plano 3.
- P6: ficou sem o trecho "uma funcionalidade não importa o interior de outra", que a pesquisa condicionava a um lint que o plano não adotou; a app importa direto o arquivo da outra funcionalidade, sem *barrel files*.
- A cena da tarefa 7 não segue a P12 (uma malha por elemento) nem a P13 (`frameloop` padrão). Ficou no "Em aberto" do `takt-web-app.md`, para o sub-plano 3.

**Commit sugerido:** `docs: document the web app and its conventions` · arquivos: os acima

---

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | `LanguageSelect` e a T3 dependiam do store da T4 | autorrevisão | Sim | Seletor e `useDocumentLanguage` movidos para a T4 |
| 2 | Auxiliares de teste sem proibição de import fora dos specs | autorrevisão | Sim | Regra e testes de conformidade na T1 |
| 3 | Casas decimais dos indicadores sem decisão | autorrevisão | Sim | Uma casa, nas decisões do autor |
| 4 | Comportamento sem WebGL2 afirmado sem conferir | autorrevisão | Sim | Marcado como estimativa no foco 13 |
| 5 | O noturno roda os testes da app sem Chromium | plan-reviewer, erro | Sim | `nightly.yml` na T8 e no `workspace.md` (conferido: `nightly.yml` roda `run-many -t test --coverage`) |
| 6 | O ESLint leria `build` e `.react-router` | plan-reviewer, erro | Sim | `ignores` na app e verificação 7 da T1 (conferido: a raiz ignora só `dist`, `out-tsc` e afins) |
| 7 | Nada dava o store nem o armazenamento aos componentes | plan-reviewer, erro | Sim | `useAppStoreApi`, `loadAppData` com `storage` e `LanguageSelect({ storage })` |
| 8 | `app-store-context.tsx` quebraria o `only-export-components` | plan-reviewer, erro | Sim | Separado em contexto (`.ts`) e componente (`.tsx`) |
| 9 | O `AppConfig` do `use-intl` quebraria o `naming-convention` | plan-reviewer, erro | Sim | Exceção só em `app-config.ts`, com teste de conformidade |
| 10 | Auxiliares de teste sem spec e fora de `tests/helpers/`; sem `catchError` | plan-reviewer, erro | Sim | Conferido no guia, seção 10; pasta, specs e `catchError` nas T2 e T3 |
| 11 | `plant-schema.md` não atualizado | plan-reviewer, erro | Sim | Na T9 (conferido: o documento lista cada caminho exportado) |
| 12 | Depois de um `error`, a próxima execução ficaria parada | plan-reviewer, sugestão | Sim | Worker descartado no `error`; testes na T5 e na T6 |
| 13 | `root.tsx` com lógica excluída; `home.tsx` sem teste nem exclusão | plan-reviewer, sugestão | Sim | `loadAppData` testado; `home.tsx` excluído como montagem, coberto pelo ponta a ponta |
| 14 | Pergunta só do modo turno | plan-reviewer, sugestão | Sim | Os três modos, com textos das fontes citadas |
| 15 | Teste de lint "app não importa a `takt-core-api`" retirado sem decisão | plan-reviewer, sugestão | Sim | Linha nas decisões e nota no roteiro (T9) |
| 16 | Malhas soltas contra o `InstancedMesh` do ADR-0012 | plan-reviewer, sugestão | Sim | Nota na T7: substituto temporário do roteiro |
| 17 | Teste de lint com três Acts | plan-reviewer, sugestão | Sim | `it.each` |
| 18 | Ações do store como métodos quebram o `unbound-method` | plan-reviewer, sugestão | Sim | Propriedades de função |
| 19 | "continue" tomado como aprovação | plan-reviewer, suposição | Sim | O usuário confirmou: "concordo com as três recomendações" |
| 20 | `vitest-browser-react` contra a P15 escrita para a Testing Library | plan-reviewer, suposição | Sim | A P15 vale igual; o guia cita a biblioteca usada |
| 21 | Data do plano (17/12) diferente da de hoje | plan-reviewer, não julgado | Sim | Corrigida para 16/12/2026, com o arquivo renomeado |
