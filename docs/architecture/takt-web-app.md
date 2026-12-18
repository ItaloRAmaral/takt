# A app web (`takt-web-app`)

> **Resumo.** Como a app web é construída hoje. É uma app React Router 8 em modo *framework*, só de cliente (`ssr: false`). Ela abre no idioma do navegador, valida a planta de exemplo ao carregar e roda o motor num Web Worker. Mostra a vazão e o WIP médio com o intervalo de confiança e desenha uma caixa 3D por elemento. O porquê está no [ADR-0012](../adr/0012-front-end.md), no [ADR-0009](../adr/0009-estrategia-de-testes.md) e no [PDR-0016](../pdr/0016-idiomas.md); o plano que a construiu é a [fatia vertical](../plans/2026-12-16-marco-2-fatia-vertical.md) (sub-plano 1b do [roteiro do marco 2](../plans/2026-12-16-roteiro-marco-2.md)), cujas notas de execução registram cada desvio.

Atualizado em 18/12/2026 (sub-plano 1b concluído).

## Estrutura

Em `apps/takt-web-app/`, o código fica em `app/`, organizado por funcionalidade (convenção P6 do [guia, seção 9](code-style.md#9-web-takt-web-app)):

| Onde | O que tem |
| --- | --- |
| `root.tsx` | Rota raiz: `clientLoader`, `Layout` (o `<html>`, com `<title>Takt</title>`), `HydrateFallback`, `ErrorBoundary` e o componente `App` |
| `routes.ts`, `routes/home.tsx` | A lista de rotas e a única página |
| `load-app-data.ts` | `loadAppData`, a lógica do `clientLoader`: o idioma inicial e a planta validada |
| `app-providers.tsx` | `AppProviders`: entrega o store pelo contexto, envolve a árvore no `IntlProvider` e liga o `lang` do `<html>` |
| `i18n/` | Idioma inicial, preferência guardada, mensagens dos dois idiomas, tipos do `use-intl`, seletor de idioma |
| `plant/` | `loadDemoPlant`, que valida a planta de exemplo |
| `store/` | O store Zustand, o contexto e os Hooks de leitura |
| `simulation/` | Mensagens do Worker, o *handler*, o Worker, o cliente da página e `runScenario` |
| `results/` | O painel da execução, o valor de um indicador e a lista de peças |
| `scene/` | A cena 3D: posição das caixas, as caixas e o `<Canvas>` |
| `errors/` | A página de erro inesperado, nos dois idiomas |
| `tests/helpers/` | Auxiliares só de teste, cada um com o spec ao lado; o lint proíbe importá-los fora dos specs |

Fora de `app/` ficam:

- `e2e/`: o ponta a ponta do Playwright e o teste no Node que fixa os números esperados;
- a configuração: `vite.config.mts`, `vitest.config.mts`, `playwright.config.ts`, `react-router.config.ts`, `eslint.config.mjs` e os `tsconfig`. São quatro `tsconfig`: o `tsconfig.json` só faz referência aos outros três (`app`, `worker` e `spec`).

**Dependências** (`package.json` da app, versões exatas): React e React DOM 19.3.1, `react-router` 8.5.4, `use-intl` 4.16.1, `zustand` 5.1.0, `three` 0.186.1, `@react-three/fiber` 9.8.2, e o motor e o esquema como `workspace:*`. As ferramentas ficam na raiz ([workspace.md](workspace.md)). O estilo é Tailwind v4 (`app/app.css`, com `@import "tailwindcss"`); a Base UI e o shadcn/ui entram no sub-plano 4 (ADR-0012, item 8).

## Da abertura ao resultado

1. **Build.** Com `ssr: false`, o `react-router build` gera `build/client/index.html` a partir da rota raiz, sem páginas pré-renderizadas; o `HydrateFallback` é um `<main aria-busy="true">` sem dado. O `<StrictMode>` vem da entrada padrão do cliente do `@react-router/dev` 8.5.4 (`entry.client.tsx`, conferida no pacote); a app não tem entrada própria.
2. **Carga.** O `clientLoader` chama `loadAppData(navigator.languages, () => localStorage, demoLine)`. Essa função escolhe o idioma inicial (RN-I18-001) e valida a planta de exemplo, importada como `@takt/plant-schema/examples/demo-line.json`. Uma planta inválida é defeito do pacote: `loadDemoPlant` lança um `Error` com os problemas em `cause`, e o `ErrorBoundary` mostra a `UnexpectedErrorPage`. Essa página tem o texto nos dois idiomas e não depende do `IntlProvider`, porque a raiz pode falhar antes dele.
3. **Store.** O `App` lê `{ plant, locale }` com `useLoaderData<typeof clientLoader>()` e cria o store uma vez, num `useState`.
4. **Página.** A `Home` cria uma vez, ela mesma, o armazenamento da preferência (`openLocaleStorage(() => localStorage)`) e o cliente da simulação. O armazenamento não passa pelos dados da raiz: o `useLoaderData` tipa os dados como serializados, e os métodos virariam `undefined` (decisão de 17/12/2026, no plano). A página mostra o seletor de idioma, a cena e o painel da execução.
5. **Execução.** "Rodar" chama `runScenario(store, client, 'base')`. O cliente cria o Worker no primeiro uso; o Worker roda `run(plant, 'base', { recordLog: false })` e devolve o `RunResult` por clone estruturado; o store guarda o resultado.

## Estado

Um store Zustand só, criado por fábrica: `createAppStore({ plant, locale })` devolve um `StoreApi<AppState>` do `zustand/vanilla`. Ele é entregue pelo `AppStoreContext` e lido por `useAppStore(selector)`; `useAppStoreApi()` dá o store às funções que o mudam (`chooseLocale`, `runScenario`). As convenções são as P9 a P11 do guia.

| Campo | O que guarda |
| --- | --- |
| `plant` | A planta de exemplo validada, só leitura no marco 2 |
| `locale` | `'pt-BR'` ou `'en'` |
| `run` | `idle`, `running`, `done` (com o `result`) ou `failed` |
| `localeChosen`, `runStarted`, `runFinished`, `runFailed` | As ações, com nome de evento, guardadas como propriedades de função (por causa do `unbound-method`) |

As fatias do ADR-0012 (documento, interface, reprodução) ainda não existem. O store do 1b é a semente delas, e os sub-planos 4 e 5 as separam.

## Idioma

- **`i18n/locale.ts`:**
  - `detectInitialLocale` pega o primeiro idioma da lista do navegador que seja português ou inglês, pelo trecho antes do primeiro `-`, em minúsculas; sem nenhum dos dois, abre em português.
  - `initialLocale` usa o idioma guardado; sem ele, o do navegador.
  - `storeLocale` guarda a escolha na chave `takt.locale` do `localStorage`.
  - `openLocaleStorage` devolve `null` quando o navegador bloqueia o armazenamento. Uma leitura ou escrita que lança também não quebra nada: a escolha vale até a página fechar (UC-I18-001, 4a).
- **Mensagens** em `i18n/messages/pt-BR.json` e `en.json`, com os *namespaces* `language`, `run`, `indicator` e `partCounts`. O tipo `Messages` vem do arquivo em português, e o `app-config.ts` aumenta o `AppConfig` do `use-intl` com `Locale` e `Messages`; assim, uma chave inexistente é erro de tipo. Testes conferem que os dois idiomas têm as mesmas chaves e que todo plural tem o caso `=0`.
- **Formato:** o `IntlProvider` usa `timeZone: 'UTC'`. Os números passam pelo `useFormatter` ou pelo ICU, nunca por `toFixed`.
- **Seletor:** um `<select>` nativo com rótulo. `chooseLocale` muda o store e guarda a escolha. O `useDocumentLanguage` acerta o `lang` do `<html>`, que o `Layout` escreve como `pt-BR`. Trocar o idioma mantém a execução e o resultado (UC-I18-001, passo 3).

## Worker

O desenho tem três partes, porque a cobertura v8 não conta o código que roda dentro de um Worker ([vitest #4899](https://github.com/vitest-dev/vitest/issues/4899)):

- **`simulation-messages.ts`:** o pedido `RunRequest` (`{ type: 'run', plant, scenarioId }`) e as respostas `{ type: 'result', result }` e `{ type: 'unexpectedError' }`. As guardas `isSimulationRequest` e `isSimulationResponse` conferem o objeto, o `type` e os campos de topo, nos dois sentidos.
- **`simulation-handler.ts`:** `handleSimulationMessage(data, post)`, puro e testado no Node. Qualquer exceção do motor, ou pedido fora do formato, vira `unexpectedError`: no 1b todo erro é inesperado, e o sub-plano 2 separa os esperados (ADR-0013).
- **`simulation-client.ts`:** `createSimulationClient(createWorker)`, testado com um Worker falso. O cliente cria o Worker no primeiro `run` e o reaproveita depois. Atende um cenário por vez; a guarda do `runScenario` garante isso, e o botão só sinaliza, com `aria-disabled`. Ele rejeita com `Error` quando chega `unexpectedError`, quando chega uma mensagem fora do formato ou quando o Worker dispara `error`. No `error`, descarta o Worker, e o próximo `run` cria outro.

A entrada `simulation.worker.ts` só liga o `onmessage` ao *handler*. O `create-browser-worker.ts` faz `new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' })`. O `vite.config.mts` fixa `worker.format: 'es'`, para o dev e o build usarem o mesmo formato.

O build gera o Worker como arquivo separado, `build/client/assets/simulation.worker-*.js` (cerca de 47 KB, com o motor), sem `blob:`: uma CSP futura só precisa de `worker-src 'self'`, e o `?worker&inline` fica proibido. O `tsconfig.worker.json` confere os tipos do Worker com `lib` `WebWorker`, sem dar `DOM` ao resto.

O sub-plano 2 engrossa o protocolo: `suggestWarmup`, o log em colunas, os erros esperados e o cancelamento.

## Resultado

- **`RunPanel`:**
  - O botão "Rodar" usa `aria-disabled` e `aria-busy` durante a execução, e não `disabled`: com `disabled`, o foco caía no `<body>`. A guarda do `runScenario` barra a segunda execução.
  - Um `<p role="status">` diz "Rodando a simulação…" e, depois, "Simulação concluída.". A falha aparece num `role="alert"` com a mensagem genérica.
  - Com o resultado, o painel mostra o modo e a pergunta que ele responde (RN-SIM-012, um ICU `select` sobre `RunResult.mode`), a vazão e o WIP médio, e a lista de peças.
- **`IndicatorValue`:**
  - Renderiza `<dt>` e `<dd>` dentro de um `<div>`, para ir num `<dl>`. A média aparece com uma casa decimal, dentro de `<data value>`, que guarda a média exata; o ponta a ponta compara esse valor.
  - Entre parênteses vêm o intervalo ("IC 95%: a a b") e "k de N replicações" quando nem todas têm valor; sem média, "sem valor" (RN-SIM-003).
- **`finalPartCounts` e `FinalPartCountList`:** as peças de cada fonte, estação, buffer e esteira no fim da primeira replicação, lidas do `finalState`, na ordem da planta. A expedição e o refugo ficam de fora; zero aparece como "nenhuma peça".

Os textos são do autor e são revistos no sub-plano 4.

## Cena

O `PlantScene` monta o `<Canvas>` do R3F:

- **Câmera:** em `[colunas / 2, colunas × 0,6, linhas × 1,5]`, com `fov` 50, olhando para o centro da grade.
- **Luz:** uma ambiente e uma direcional; só a ambiente deixava as faces das caixas iguais.
- **Caixas:** o `PlantBoxes` desenha uma malha por elemento, com `name` igual ao `id`. A posição vem de `boxPosition`, com centro na grade, altura `BOX_HEIGHT` (1) e 90% da área das células.

É um marcador de lugar: o sub-plano 3 troca as caixas pelos `InstancedMesh` por tipo, com rotação, câmera orbital e enquadramento.

A cena não calcula resultado (RN-SIM-002). As peças da lista vêm do motor.

## Testes

- **Vitest com dois projetos** (`vitest.config.mts`):
  - `takt-web-app`, em Node: `app/**/*.spec.{ts,tsx}` e `e2e/**/*.spec.ts`. Cobre funções puras, store, Worker e cena; a cena é testada pelo `@react-three/test-renderer`, sem WebGL.
  - `takt-web-app-browser`, no modo navegador, no Chromium *headless* pelo `@vitest/browser-playwright`: `app/**/*.browser.spec.tsx`, os componentes, com o `vitest-browser-react` e o `userEvent` de `vitest/browser`.
- **Cobertura** v8 sobre `app/**/*.{ts,tsx}`, somada entre os dois projetos (conferido no 1b), com o mínimo de 90% de linhas e de ramos do ADR-0009. Em 18/12/2026, a app estava em 99,4% das linhas e 97,1% dos ramos. Exclusões, cada uma com o motivo também no `vitest.config.mts`:

| Arquivo | Motivo |
| --- | --- |
| `app/root.tsx` | Montagem; a lógica do `clientLoader` está no `loadAppData`, testado; coberto pelo ponta a ponta |
| `app/routes.ts` | Configuração das rotas |
| `app/routes/home.tsx` | Montagem da página com componentes testados; coberta pelo ponta a ponta |
| `app/simulation/simulation.worker.ts` | Entrada do Worker; a cobertura v8 não conta código no Worker |
| `app/simulation/create-browser-worker.ts` | Uma linha com `new Worker`; coberta pelo ponta a ponta |
| `app/scene/plant-scene.tsx` | `<Canvas>`, câmera e luzes, só desenho; as caixas são testadas no `PlantBoxes` |

- **Ponta a ponta** (`pnpm nx e2e takt-web-app`):
  - Usa o Playwright, só com o projeto `chromium`. Arquivos `e2e/*.e2e.ts`; saídas em `test-output/playwright`.
  - O `webServer` sobe `vite preview` sobre o `build/client`, na porta 4300, e o alvo `e2e` depende do `build`. Assim, o teste roda o pacote de produção, com o motor empacotado e minificado no Worker.
  - Os testes:
    - `RN-SIM-001: the production build runs the demo plant to the same indicators as Node`: compara o `value` do `<data>` da vazão e do WIP médio com `EXPECTED_DEMO_RUN`;
    - os três de UC-I18-001: abre no idioma do navegador, troca sem recarregar, abre no idioma escolhido na visita seguinte;
    - `the CI browser has WebGL2`.
- **Números fixados:** `e2e/expected-demo-run.ts` guarda a versão do motor (0.4.0) e as duas médias do cenário `base`, tiradas de uma execução no Node. O teste Node `e2e/expected-demo-run.spec.ts` confere esses números com `toBe`. Uma versão nova do motor faz esse teste falhar e pede atualizar o arquivo; só então o ponta a ponta compara o navegador com o Node de novo.
- **Tempo-limite:** os `describe` dos specs que rodam o motor inteiro (`simulation-handler.spec.ts`, `expected-demo-run.spec.ts`) e o do `lint-conformance.spec.ts` têm 30 s. Sozinhos, os specs do motor levam cerca de 0,7 s, mas o do *handler* passou dos 5 s padrão no `run-many` com os três projetos em paralelo (18/12/2026). No ponta a ponta, a espera pelo fim da simulação é de 20 s, abaixo dos 30 s que o Playwright dá a cada teste.
- **Lint:** o `app/lint-conformance.spec.ts` confere as regras próprias da app (as do [workspace.md](workspace.md#lint)).

## Nx e build

- **Projeto escrito à mão.** O gerador `@nx/react:app --use-react-router` do Nx 24.1.1 cria React Router 7 com SSR (pesquisa [Pilha do marco 2](../research/pilha-do-marco-2.md), seção 3). O plugin inferido `@nx/react/router-plugin` serve com o 8, o que responde ao item do "Em aberto" do ADR-0012 sobre o plugin do Nx. Ele infere só `build` e `dev`; o `typecheck` é o do `@nx/js/typescript` (`tsc --build`), e a app não usa o *typegen* do React Router. O `e2e` vem do `@nx/playwright/plugin`, e o `test`, do `@nx/vitest`.
- **`projectType`:** com `ssr: false`, o plugin do React Router marca o projeto como biblioteca, e o `@nx/enforce-module-boundaries` acusava "biblioteca com build importando biblioteca sem build". Por isso o `package.json` da app declara `"projectType": "application"`.
- **Fronteiras:** a app tem as tags `type:app` e `scope:web` (ADR-0001). O Nx liga um nome de pacote a um projeto pelo `exports` ou pelo `main` do `package.json`, e a app não tem nenhum dos dois. Por isso a regra das tags só reconhece um import da app por caminho relativo, e é assim que o teste `rejects importing the web app in a shared library` do esquema a exercita. Se a app ganhar `exports`, o nome `@takt/takt-web-app` passa a valer também. A regra "app não importa app" espera a segunda app, a `takt-core-api` (marco 4).
- **Sem `@vitejs/plugin-react`:** o `reactRouter()` cuida do build. Nos testes, o JSX passa pela transformação padrão do Vite.

## Em aberto

- **Navegador sem WebGL2:** fora do 1b. Estimativa, não conferida no R3F: a rota cai na página de erro. O aviso, com o resto da app funcionando, é do sub-plano 3 (UC-SIM-006, \*b).
- **Cena fora da P12 e da P13:** o `PlantBoxes` desenha uma malha por elemento, e não um `InstancedMesh` por tipo (P12); o `<Canvas>` usa o `frameloop` padrão, que redesenha a cada quadro, e não `"demand"` (P13). O sub-plano 3 troca a cena inteira e fecha os dois.
- **Navegador do CI:** o CI instala só o `chromium-headless-shell` (`--only-shell`). Estimativa: os testes de componente e o ponta a ponta usam esse binário, porque rodam sem janela; o CI do pull request do 1b confirma.
- **Falha não explicada no modo navegador:** na primeira rodada da T4, os testes do `LanguageSelect` falharam sem mensagem visível e não falharam mais. Palpite: o Vite recarregou a página ao otimizar o `use-intl` e o `zustand` pela primeira vez. Se aparecer no CI, a correção é `optimizeDeps.include`.
