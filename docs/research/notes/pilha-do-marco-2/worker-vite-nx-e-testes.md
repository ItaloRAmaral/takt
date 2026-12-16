# Web Worker com o motor do workspace numa app Vite + React no Nx: empacotamento, cancelamento, transferência e testes, estado em dezembro de 2026

> Convenções destas notas: **Cited Findings** são fatos com fonte. Em **Inferences**, cada item vem marcado como **[estimativa]** (deduzida dos fatos citados) ou **[palpite]** (opinião ou extrapolação sem base direta). Todas as fontes foram acessadas em **2026-12-16**. Versões e datas de pacotes vêm de consultas diretas ao `registry.npmjs.org` nessa data. Fatos sobre o repositório vêm da leitura dos arquivos dele (sem instalar nem rodar nada); fatos sobre o Playwright 1.65.0 instalado vêm da leitura do pacote em `node_modules` (só leitura). Informação anterior a 2025 vem sinalizada como **(info antiga)**.
>
> Contexto do briefing: Nx 24.0.3, pnpm 12.16.0, TypeScript 6.0.3, Vite 8.3.5 (instalado na raiz), Vitest 5.0.5 com `@vitest/browser-playwright` 5.0.5, Playwright 1.65.0. Roteiro aprovado: `docs/plans/2026-12-16-roteiro-marco-2.md`.

## 1. Criar o Worker no Vite 8 e empacotar o motor a partir do código-fonte

### Takeaway
A forma recomendada pelo Vite é `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })`, com o `new URL` escrito **dentro** do `new Worker` e opções literais. O `?worker` também é suportado. No build, o Worker vira um *chunk* separado, empacotado pelo Rolldown com as opções de `worker.*`. **O formato padrão do Worker no build é `iife`, enquanto no dev o Worker roda como módulo ES nativo.** Para os dois serem iguais, fixe `worker.format: 'es'`. O `@takt/sim-engine` é um pacote ligado do workspace, cujo `exports` aponta para `src/index.ts`. O Vite trata pacotes ligados como código-fonte e não os pré-empacota, e isso basta para o Worker importar o motor. Não achei relato de falha nesse caminho exato (Worker na app importando uma lib de código-fonte). As falhas de Vite 8/Rolldown com Workers achadas são de outros padrões: Worker publicado por uma biblioteca, Service Worker e top-level await.

### Cited Findings
- **Versões (registro do npm):**
  - `vite` `latest` = 8.4.4 (2026-12-15); a raiz do Takt tem 8.3.5.
  - `rolldown` `latest` = 1.5.1 (2026-12-16); o lockfile tem 1.2.15.
  - `vitest` `latest` = 5.1.2 (2026-11-25); o Takt tem 5.0.5.
  - `playwright` `latest` = 1.66.0 (2026-12-10); o Takt tem 1.65.0.
  - `@nx/vite`, `@nx/playwright` e `@nx/react` `latest` = 24.1.1 (2026-12-03). A versão 24.0.3, que casa com o Nx instalado, saiu em 2026-10-30. O peer do `@nx/vite` 24.0.3 é `vite ^5 || ^6 || ^7 || ^8`.
  - O `@nx/playwright` 24.0.3 tem peer `@playwright/test ^1.36.0`. O Takt hoje só tem `playwright`, sem `@playwright/test`.
  - — [npm registry](https://registry.npmjs.org/vite) (uma consulta por pacote)
- **Criação do Worker no Vite:**
  - `new Worker(new URL('./worker.js', import.meta.url))` "leans closer to the standards and is the **recommended** way to create workers". O construtor aceita opções para criar Workers "module".
  - A detecção só funciona se "the `new URL()` constructor is used directly inside the `new Worker()` declaration". Além disso, "all options parameters must be static values (i.e. string literals)".
  - Alternativa: importar com `?worker` ou `?sharedworker`, cujo *export default* é um construtor.
  - Sobre `import` dentro do Worker: "During development this relies on browser native support, but for the production build it is compiled away."
  - No build, o Worker sai como *chunk* separado. `?inline` o embute em base64, e `?url` devolve a URL.
  - — [Vite: Features, Web Workers (v8.4.2 na página)](https://vite.dev/guide/features#web-workers)
- **Opções `worker.*`:**
  - `worker.format`: `'es' | 'iife'`, **padrão `'iife'`**.
  - `worker.plugins`: "Note that config.plugins only applies to workers in dev, it should be configured here instead for build."
  - `worker.rolldownOptions` existe, e `worker.rollupOptions` é um alias depreciado dela.
  - — [Vite: Worker Options](https://vite.dev/config/worker-options)
- **Pacotes ligados no monorepo:** "Vite automatically detects dependencies that are not resolved from `node_modules` and treats the linked dep as source code. It will not attempt to bundle the linked dep". Isso "requires the linked dep to be exported as ESM". — [Vite: Dependency Pre-Bundling, Monorepos and Linked Dependencies](https://vite.dev/guide/dep-pre-bundling)
- **TypeScript no Vite:** o Vite "only performs transpilation on .ts files and does NOT perform type checking" e exige `isolatedModules: true`. A página não trata de importar `.ts` com extensão `.js`. — [Vite: Features, TypeScript](https://vite.dev/guide/features)
- **`server.fs.allow` (dev):** o Vite procura a raiz do workspace (por `workspaces` no `package.json`, `lerna.json` ou `pnpm-workspace.yaml`) e a libera por padrão. Definir `server.fs.allow` à mão desliga essa detecção, a menos que se use `searchForWorkspaceRoot`. — [Vite: Server Options](https://vite.dev/config/server-options#server-fs-allow)
- **Build:**
  - `build.minify` tem padrão `'oxc'` no cliente.
  - `build.sourcemap` tem padrão `false` (também aceita `true`, `'inline'` e `'hidden'`).
  - `build.target` tem padrão `'baseline-widely-available'` = Chrome/Edge 111, Firefox 114, Safari/iOS 16.4.
  - A página de opções de build não fala de Workers além do `maxWorkers` do Terser.
  - — [Vite: Build Options](https://vite.dev/config/build-options)
- **Workers módulo no Firefox:** chegaram no Firefox 114 (06/06/2023). **(info antiga)** — [MDN: Firefox 114 for developers](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/114)
- **Problemas de Vite 8/Rolldown com Workers achados (nenhum no padrão do Takt):**
  - Uma biblioteca que publica o próprio Worker por `new URL(..., import.meta.url)`, com um plugin próprio de emissão, perdeu o *asset* do Worker ao migrar para o Vite 8.4.2: dá 404 no build de produção. Issue aberta em 14/12/2026, em *backlog*. — [paddleocr-js #31](https://github.com/uzen-zone/paddleocr-js/issues/31)
  - Num Service Worker, o Rolldown 1.0.0-rc.1 trocou `output.inlineDynamicImports` por `output.codeSplitting: false`. Sem isso, `import()` dinâmico vira *chunk* separado, o que Service Workers não aceitam. PR aberto em 19/10/2026, não mergeado. — [vite-plugin-pwa #958](https://github.com/vite-pwa/vite-plugin-pwa/pull/958)
  - Top-level await num Worker falha com o formato `iife` padrão. Fonte secundária: resumo de busca sobre um guia de migração do Vite 8, não conferido no changelog. — [nerdleveltech: vite 8 build fails after upgrade](https://nerdleveltech.com/vite-8-build-fails-after-upgrade.md)
  - **(info antiga)** Dentro de uma dependência pré-empacotada, `new URL('./x', import.meta.url)` resolve para a pasta de pré-empacotamento e quebra. — [vite #10839](https://github.com/vitejs/vite/issues/10839)
- **Repositório:**
  - `@takt/sim-engine` e `@takt/plant-schema` têm `exports` com `types`, `import` e `default` apontando para `./src/*.ts`, sem condição própria (`libs/*/package.json`).
  - O `tsconfig.base.json` declara `customConditions: ["@takt/source"]`, mas nenhum `exports` usa essa condição.
  - O código do motor importa com extensão `.js` (`'./modes/run.js'`), e o Vitest, que usa o resolvedor do Vite, já roda esses arquivos no Node e nos três navegadores (`libs/sim-engine/vitest.limits.config.mts`, `measurements/limits/limits.browser.measure.ts`).
  - O motor usa `erasableSyntaxOnly` e `lib: ["ES2025"]`, e o `build` do Nx nas libs emite só `.d.ts` em `dist/` (`emitDeclarationOnly`).
- **Formato da documentação do Nx:**
  - O `@nx/vite/plugin` infere `build` (só em projeto "buildable", por exemplo com `index.html` na raiz), `dev` (o antigo `serve` está depreciado), `preview` (serve o build, depois do `build`), `serve-static` e `typecheck`. Os nomes são configuráveis por `buildTargetName`, `previewTargetName`, `devTargetName`, `serveStaticTargetName` e `typecheckTargetName`.
  - A página não trata de libs resolvidas pelo código-fonte nem de `nxViteTsPaths`.
  - — [Nx docs, fonte: @nx/vite introduction (repo nrwl/nx, astro-docs)](https://raw.githubusercontent.com/nrwl/nx/master/astro-docs/src/content/docs/technologies/build-tools/vite/introduction.mdoc). As páginas do nx.dev são renderizadas no cliente e não abriram pelo fetch.
  - O Nx 21.5 trocou a condição `development` por uma condição única do workspace (como `@my-org/source`), que deve vir primeiro no `exports` e entrar em `resolve.conditions` do Vite/Vitest. — Resumo de busca sobre [Nx: testing without building dependencies](https://nx.dev/docs/technologies/test-tools/vitest/guides/testing-without-building-dependencies) e [@nx/js migrations](https://nx.dev/technologies/typescript/api/migrations), não aberto diretamente.

### Inferences
- **[estimativa]** Para o Takt, o caminho mais simples e mais próximo do padrão é `new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' })` dentro da app, com `worker: { format: 'es' }` no `vite.config`. Com o `iife` padrão, o dev roda o Worker como módulo ES nativo, sem empacotar, e o build entrega um IIFE empacotado: dois artefatos diferentes. Com `'es'`, o formato fica igual nos dois ambientes, e o Rolldown não falha se um dia o Worker tiver `import()` dinâmico ou top-level await. Todos os navegadores do alvo do Vite 8 (Firefox ≥ 114, Safari ≥ 16.4) aceitam Worker módulo. A combinação `format: 'es'` + `type: 'module'` não foi conferida num build.
- **[estimativa]** Como o `exports` do motor aponta o `default` para `src/index.ts`, o Vite não precisa de `resolve.conditions` nem de `customConditions`: resolve pelo symlink do pnpm e trata o pacote como código-fonte ligado, porque está fora de `node_modules` depois do symlink. A condição `@takt/source` do `tsconfig.base.json` não entra nessa resolução. O fato de o Vitest já rodar o motor no navegador mostra que o resolvedor do Vite já lida com os imports `.js` → `.ts` do motor.
- **[estimativa]** O Vite só transpila, sem conferir tipos. O `typecheck` do Nx tem de cobrir o arquivo do Worker com `lib: ["WebWorker"]` (ou `DOM`) só nesse arquivo, sem levar `DOM` ao motor. Um `tsconfig` separado para o Worker (por exemplo `tsconfig.worker.json`) é a forma comum, mas não conferi isso na doc do Nx.
- **[estimativa]** O Oxc minifica o motor no build de produção. Minificar não deveria mudar aritmética de `number`, mas é exatamente esse risco que o teste de ponta a ponta do 1b cobre ("o Vite empacotar o motor no Worker não muda o resultado"). Uma busca simples no motor e no esquema não achou built-ins recentes (`toSorted`, métodos de `Set`, `Iterator.from`, `Object.groupBy`), que o alvo `baseline-widely-available` (Firefox 114, Safari 16.4) não teria. O Vite não injeta polyfills.
- **[estimativa]** Com a CSP do proxy do ADR-0012, o Worker como *chunk* separado só precisa de `worker-src 'self'` (ou de `script-src 'self'`, quando `worker-src` não está definido). `?worker&inline` exigiria `blob:` ou `data:` e deve ser evitado.
- **[palpite]** Sourcemaps do Worker seguem `build.sourcemap`, mas a doc do Vite não diz isso para Workers. Conferir no 1b se o `.map` do *chunk* do Worker sai.

### Gaps
- A doc do Vite não diz qual é a regra quando `worker.format` é `'iife'` e o construtor passa `{ type: 'module' }`, nem se `build.sourcemap` vale para Workers.
- Não achei relato, nem bom nem ruim, de um Worker de app Vite 8 importando uma lib de workspace exportada como `.ts` por `exports`.
- As páginas do nx.dev não abriram pelo fetch. A doc do Nx sobre *TS solution* com Vite foi lida só por resumo de busca.

## 2. `terminate()` e mensagens atrasadas de um Worker antigo

### Takeaway
A especificação diz que encerrar um Worker dedicado esvazia a fila de mensagens da porta do lado da página. Mas o algoritmo roda **em paralelo**, e nem a especificação nem o MDN garantem que nenhuma mensagem já enfileirada seja entregue entre o `terminate()` e esse esvaziamento. A defesa do roteiro (ignorar mensagens de um Worker que não é o atual) é correta e barata. Comparar a instância capturada no *closure* com o Worker atual é mais simples e mais robusto que olhar `event.target`. Também vale desligar o *handler* (`worker.onmessage = null`) ao encerrar.

### Cited Findings
- **HTML Living Standard, "terminate a worker" (`#terminate-a-worker`):** "When a user agent is to terminate a worker, it must run the following steps in parallel with the worker's main loop". Os passos:
  1. "Set the worker's WorkerGlobalScope object's closing flag to true."
  2. Se houver tarefas na fila do *event loop* do Worker, "discard them without processing them".
  3. "Abort the script currently running in the worker."
  4. Se for um Worker dedicado, "empty the port message queue of the port that the worker's implicit port is entangled with" (a porta externa, do lado da página).
  - Os passos do método são "terminate a worker given this's worker".
  - O construtor faz "Set outsidePort's message event target to this", ou seja, as mensagens chegam no objeto `Worker`.
  - — [HTML Standard: Workers](https://html.spec.whatwg.org/multipage/workers.html)
- **MDN:** `terminate()` "immediately terminates the Worker. This does not offer the worker an opportunity to finish its operations; it is stopped at once." Não fala de mensagens pendentes. — [MDN: Worker.terminate()](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate)
- **DOM Standard:**
  - `event.target` "Returns the object to which event is dispatched".
  - Ao despachar, o algoritmo só chama ouvintes "whose removed is false".
  - Remover um ouvinte faz "Set listener's removed to true".
  - — [DOM Standard: inner invoke](https://dom.spec.whatwg.org/#concept-event-listener-inner-invoke)
- **(info antiga)** Em 2008, na lista do WHATWG, Alexey Proskuryakov (WebKit) propôs que, depois do `terminate()`, nenhuma mensagem fosse despachada aos ouvintes do Worker. O WebKit tem um teste de encerramento com muitas mensagens de `MessagePort` não entregues. — [public-whatwg-archive, 2008-11](https://lists.w3.org/Archives/Public/public-whatwg-archive/2008Nov/0419.html); [WebKit LayoutTest termination-with-port-messages](https://webkit.googlesource.com/WebKit/+/master/LayoutTests/fast/workers/termination-with-port-messages.html)

### Inferences
- **[estimativa]** Pelo passo 4, o caso normal é a mensagem enfileirada ser descartada. Mas o algoritmo roda "in parallel", então existe uma janela teórica entre o retorno de `terminate()` e o esvaziamento da fila. A tarefa da página pode também já ter sido tirada da fila. A especificação não fecha essa janela de forma explícita, e não achei teste do WPT que a feche. Logo, a conferência "Worker atual" é necessária, não cerimônia.
- **[estimativa]** A forma robusta é cada Worker ganhar o seu *handler* num *closure*: `const worker = create(); worker.onmessage = (event) => { if (worker !== currentWorker) return; … }`. Também dá para comparar `event.currentTarget`/`event.target` com o atual, já que as mensagens são despachadas no objeto `Worker`. O *closure* não depende do evento, é testável em Node com um Worker falso e não precisa de *cast* de `EventTarget` para `Worker`.
- **[estimativa]** Encerrar = `worker.onmessage = null; worker.onerror = null; worker.terminate(); currentWorker = create()`. Atribuir `null` a um *event handler* remove o ouvinte, e o DOM não chama ouvintes removidos. Isso fecha a janela mesmo para uma tarefa já na fila. A conferência do *closure* continua como segunda barreira, e é ela que o teste unitário do sub-plano 2 exercita ("mensagem de um Worker antigo ignorada").
- **[palpite]** Também tratar `messageerror` (falha ao desserializar) como erro inesperado, e não só `error`.

### Gaps
- Não achei bug aberto em Chromium, Firefox ou WebKit de 2025–2026 sobre mensagem entregue depois de `terminate()`, nem teste do WPT que cubra exatamente esse caso.

## 3. Transferir o log em colunas (*typed arrays*) e o custo do clone

### Takeaway
Só o `ArrayBuffer` é transferível; o *typed array* não. Transfira `coluna.buffer`, mandando as colunas no corpo da mensagem e os *buffers* na lista de transferência, sem repetir *buffers*. Depois da transferência, o *buffer* de quem enviou fica destacado (`byteLength` 0). Transferir é praticamente de custo constante, e o clone estruturado cresce com o tamanho dos dados. Não achei medição neutra de 2025–2026 com números próprios: os números citados em 2026 repetem um benchmark do Chrome de 2011.

### Cited Findings
- **MDN, Transferable objects:**
  - "Following a transfer, the original object is no longer usable"; o exemplo confere que `byteLength` vira `0`.
  - "Typed arrays like `Int32Array` and `Uint8Array`, are serializable, but not transferable. However their underlying buffer is an `ArrayBuffer`, which is a transferable object."
  - Os recursos transferidos "have to be attached to the data object, otherwise they would not be available on the receiving end".
  - O `ArrayBuffer` "is *literally* moved between contexts in a fast and efficient zero-copy operation".
  - — [MDN: Transferable objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects)
- **HTML Standard, `StructuredSerializeWithTransfer`:**
  - Lança `DataCloneError` com item repetido na lista ("If memory[transferable] exists"), com `SharedArrayBuffer` na lista e com *buffer* já destacado.
  - Destaca o *buffer* com "Perform ? DetachArrayBuffer(transferable)".
  - Duas *views* sobre o mesmo *buffer* geram um único registro do *buffer* (o mapa `memory` é por identidade).
  - — [HTML Standard: Structured data](https://html.spec.whatwg.org/multipage/structured-data.html)
- **Medições:**
  - **(info antiga)** Chrome Developers (Eric Bidelman; a página traz revisões de 2011-12-13 e 2016-11-03): 32 MB ida e volta a um Worker, cerca de 302 ms com clone e cerca de 6,6 ms com transferência, média de 5 execuções num MacBook Pro Core 2 Duo de 2,53 GHz. — [Transferable objects - Lightning fast](https://developer.chrome.com/blog/transferable-objects-lightning-fast)
  - **(info antiga, 2019)** Surma: até 100 KiB, `postMessage` cabe no orçamento de 100 ms "even on the slowest devices", e até ~10 KiB não ameaça um quadro de animação. Transferir um `ArrayBuffer` "is extremely fast and independent of the size". Os números são de *microbenchmarks*. — [Is postMessage slow? (surma.dev)](https://surma.dev/things/is-postmessage-slow/)
  - Smashing Magazine (Victor Ayomipo, 17/07/2026) descreve o clone estruturado como operação "synchronous blocking O(n)" e repete o número do Chrome (32 MB: < 7 ms contra ~300 ms), sem medição própria. — [When It Makes Sense To "Block" The Main Thread](https://www.smashingmagazine.com/2026/07/when-makes-sense-block-main-thread/)
  - Um relato pessoal antigo diz que, no Chrome/Edge, o custo cresce com o **número** de transferíveis numa mensagem. Fonte secundária, só por resumo de busca. — [joji.me](https://joji.me/en-us/blog/performance-issue-of-using-massive-transferable-objects-in-web-worker/)
- **Repositório:** o roteiro registra que o resultado pode chegar a ~100 MB e decide conferir na fronteira só o tipo e os campos de topo (`docs/plans/2026-12-16-roteiro-marco-2.md`, decisões).

### Inferences
- **[estimativa]** O desenho do ADR-0012 (item 7) encaixa nas regras: uma mensagem `result` com `{ …resultadoSemLog, log: { time: Float64Array, kind: Uint8Array, … } }` e lista de transferência `[time.buffer, kind.buffer, …]`. São poucas colunas, então poucos transferíveis, o que evita o problema do "muitos transferíveis". Cada coluna deve ter o próprio `ArrayBuffer`. Se duas colunas forem *views* de um mesmo *buffer*, ele tem de entrar uma vez só na lista, ou o `postMessage` lança `DataCloneError`.
- **[estimativa]** O resto do resultado (indicadores, séries, `finalState`) continua indo por clone estruturado, com custo O(n) **no fio principal** ao desserializar. Se a parte não colunar for grande (séries por fatia, por exemplo), ela também pode travar a página. Vale medir o tamanho do resultado sem o log da fábrica de exemplo no 1b ou no 2, antes de decidir se mais colunas viram *typed arrays*.
- **[estimativa]** No Worker, quem envia deve criar as colunas com o tamanho exato (ou fatiar com `slice`, que copia) antes de transferir. Uma `subarray` sobre um *buffer* maior transfere o *buffer* inteiro.
- **[estimativa]** O teste de ida e volta "colunas ↔ `LogEvent[]`" do sub-plano 2 pode incluir a passagem por `structuredClone(msg, { transfer })` no Node (API do Node ≥ 17), para conferir que a lista de transferência está certa: sem `DataCloneError` e com os *buffers* de origem destacados.

### Gaps
- Não achei benchmark neutro de 2025–2026, com metodologia, comparando clone e transferência nos três motores.

## 4. Testes: o *handler* puro, o Worker real, o build de produção e o WebGL no CI

### Takeaway
1. A lógica do Worker deve ficar num módulo puro, `handle(message, post)`, testado no Vitest em Node. O arquivo de entrada só liga `self.onmessage` a ele.
2. O lado da página recebe uma fábrica de Worker injetada e é testado com um Worker falso.
3. O Vitest em modo navegador consegue rodar um Worker real (o Vite serve o arquivo), mas não mede a cobertura dele. O roteiro já registra que esse modo não testa o pacote de produção.
4. O ponta a ponta no build de produção usa o Playwright com `webServer` apontando para `vite preview`, que é o alvo `preview` inferido pelo `@nx/vite`.
5. **O Playwright 1.65.0 já passa `--enable-unsafe-swiftshader` ao Chromium por padrão.** Firefox e WebKit headless no Linux são frágeis com WebGL2.

### Cited Findings
- **`@vitest/web-worker` 5.1.2:**
  - "Simulates Web Worker, but in the same thread", em Node, sem JSDOM.
  - Suporta `new Worker(new URL(...))` e `?worker`. Exige `self.onmessage = …` no Worker.
  - "Transferred Buffers keep their original `byteLength`", ou seja, não simula o destaque.
  - — [vitest-dev/vitest, packages/web-worker](https://github.com/vitest-dev/vitest/tree/main/packages/web-worker); [npm registry](https://registry.npmjs.org/@vitest/web-worker)
- **Worker real no modo navegador do Vitest:**
  - Na issue #4899 (aberta em 08/01/2024, ainda aberta, último comentário em 13/04/2026), o mantenedor sheremet-va diz que o `@vitest/web-worker` "is exclusively for running tests in Node.js environment" e que no navegador ele "is not needed".
  - AriPerkkio: "Coverage collection for browser's Workers is not supported". A cobertura fica num objeto global do contexto do Worker e não chega ao processo principal.
  - Em 13/04/2026, a issue registra que o suporte a `node:worker_threads` será adicionado, mas "doesn't yet consider browser mode at all".
  - — [vitest #4899](https://github.com/vitest-dev/vitest/issues/4899)
- **Playwright `webServer`:** opções `command`, `url`, `reuseExistingServer` (sugere `!process.env.CI`), `timeout` (padrão 60000 ms), `stdout`/`stderr` e `gracefulShutdown`. A página não fala de Vite. — [Playwright: Web server](https://playwright.dev/docs/test-webserver)
- **`vite preview`:** "is intended for previewing the build locally and not meant as a production server"; aceita `--port`. — [Vite: Deploying a Static Site](https://vite.dev/guide/static-deploy)
- **`@nx/playwright`:**
  - Infere `e2e` e `e2e-ci`. O `e2e-ci` é dividido por arquivo ("Atomizer").
  - O gerador aceita `--ciWebServerCommand="npx nx run <app>:preview"`: o build de produção no CI e o servidor de dev localmente.
  - `nxE2EPreset(__filename, { testDir: './e2e' })` com `webServer.reuseExistingServer: true`.
  - `installBrowsers` infere uma tarefa `playwright-install`.
  - — [Nx docs, fonte: @nx/playwright introduction (repo nrwl/nx)](https://raw.githubusercontent.com/nrwl/nx/master/astro-docs/src/content/docs/technologies/test-tools/playwright/introduction.mdoc)
- **Navegadores do Playwright:**
  - "Playwright ships a regular Chromium build for headed operations and a separate chromium headless shell for headless mode". O novo *headless* se pede com `channel: 'chromium'`.
  - `--only-shell` baixa só o *headless shell*.
  - `install --with-deps` instala as dependências do sistema.
  - A página não fala de WebGL.
  - — [Playwright: Browsers](https://playwright.dev/docs/browsers)
- **Chromium e SwiftShader:**
  - "Allowing automatic fallback to WebGL backed by SwiftShader has been deprecated … WebGL context creation will soon fail instead".
  - O *opt-in* é `--enable-unsafe-swiftshader`. Modo explícito: `--use-gl=angle --use-angle=swiftshader-webgl --enable-unsafe-swiftshader`.
  - — [Chromium Docs: Using Chromium with SwiftShader](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md)
- **Playwright 1.65.0 instalado (leitura do pacote):** a lista `chromiumSwitches` em `playwright-core/lib/coreBundle.js` inclui `"--enable-unsafe-swiftshader"`, com o comentário `// See https://issues.chromium.org/issues/40277080`. Ou seja, todo Chromium lançado pelo Playwright já aceita SwiftShader para WebGL sem flag extra.
- **Firefox e WebKit headless no Linux (relato de projeto, PR mergeado em 04/10/2026, Playwright 1.60.0 na imagem `noble`):**
  - No Firefox headless, "By default WebGL2 is blocklisted ("AllowWebgl2:false")". `webgl.force-enabled` falha com "Exhausted GL driver options". A saída foi rodar *headed* sob `xvfb-run`.
  - No WebKit Linux, um desenho isolado aparecia "one update late". A correção foi `preserveDrawingBuffer: true`.
  - — [shchilkin/artifact PR #417](https://github.com/shchilkin/artifact/pull/417)
- **(info antiga, ~2024)** Promaton relata que o WebKit não tem aceleração no *headless* e precisou rodar *headed* sob Xvfb. — [Promaton: Testing 3D applications with Playwright on GPU](https://blog.promaton.com/testing-3d-applications-with-playwright-on-gpu-1e9cfc8b54a9)
- **Repositório:** o roteiro pede ponta a ponta no build de produção só no Chromium no 1b e decide os navegadores do CI no 1b. Pede também durações curtas (cerca de 600 s simulados) para o ponta a ponta a 100x, que levaria ~5 min (achado 27 da revisão).

### Inferences
- **[estimativa]** Estrutura testável sem dependência nova (ADR-0010/0012: código próprio):
  - `simulation-worker-handler.ts` (puro): recebe a mensagem já conferida e uma função `post(message, transfer)`; chama `run`/`suggestWarmup`; traduz `SimulationError` em `expectedError`; monta as colunas e a lista de transferência. É testado no Vitest em Node, conferindo as mensagens e os *buffers* passados a `post`.
  - `simulation.worker.ts` (entrada): `self.onmessage = (e) => handle(e.data, (m, t) => self.postMessage(m, t))`. É excluído da cobertura, como o roteiro permite.
  - `simulation-client.ts` (página): recebe `createWorker: () => WorkerLike`, onde `WorkerLike` tem `postMessage`, `terminate` e `onmessage`; faz a conferência do Worker atual, o cancelamento e a recusa de mensagens malformadas. É testado em Node com um Worker falso. Só a fábrica real, de uma linha com `new Worker(new URL(...))`, fica na entrada da app.
  - O `@vitest/web-worker` não é necessário. Ele também não simula o destaque do *buffer*, que é justamente o que o teste de transferência quer ver.
- **[estimativa]** O Vitest em modo navegador roda um Worker real, porque o servidor do Vite transforma o `new URL(...)` como no dev. Mas exercita o dev (módulo nativo, sem minificar), não o build de produção, e não mede a cobertura. O roteiro já trocou esse teste pelo ponta a ponta no build (achado 25); não vale mantê-lo também.
- **[estimativa]** Ponta a ponta no build de produção, mais rápido e reprodutível:
  1. O alvo `e2e` depende do `build` da app (cacheado pelo Nx) e sobe `vite preview` com `--port` fixo e `--strictPort`. O `vite preview` serve o mesmo `dist/` que o proxy serviria, mas sem a CSP e os cabeçalhos do proxy. Esses ficam para o tema de hospedagem, ou para um servidor estático próprio no teste, se a CSP entrar antes.
  2. No CI, só o Chromium em cada PR, instalado com `--only-shell` (headless shell). Firefox e WebKit no noturno, se o 1b decidir incluí-los, com Firefox sob `xvfb-run` para ter WebGL2.
  3. Os testes que não precisam de 3D (idioma, indicador do Worker) não devem esperar o *canvas*.
  4. O teste RN-SIM-001 compara um número exibido, ou exposto em `data-*`, com uma constante calculada por um teste em Node no mesmo commit. A constante pode ser gerada por um spec Node que grava um arquivo, lido pelo Playwright, ou fixada como o *golden run* do motor.
- **[estimativa]** Como o Playwright já liga `--enable-unsafe-swiftshader`, o Chromium headless do CI deve ter WebGL2 por SwiftShader sem flags novas. Ainda assim, vale um teste de diagnóstico que leia `gl.getParameter(gl.RENDERER)` (ou `WEBGL_debug_renderer_info`) e falhe se não houver contexto WebGL2, para o "sem WebGL2" do sub-plano 3 não passar por acaso. O próprio aviso "sem WebGL2" pode ser testado em qualquer navegador, desligando o WebGL com uma flag ou com um *stub* de `getContext` via `page.addInitScript`.
- **[palpite]** Se o Chromium mudar o padrão do *headless shell* ou remover o SwiftShader, a flag padrão do Playwright pode deixar de bastar. Fixar o Playwright (já fixado) e o teste de diagnóstico dão o alarme.

### Gaps
- Não achei, na doc oficial do Playwright, uma página sobre WebGL e GPU no CI; o comportamento vem do código do pacote e de relatos de projetos.
- Não conferi a combinação headless shell do Chromium 158 + SwiftShader + WebGL2 rodando de fato (proibido rodar nesta pesquisa).
- Não abri a página do nx.dev sobre `@nx/playwright` com `vite preview` no Nx 24.0.3 especificamente (a fonte lida é o `master` da doc).

## 5. Cobertura do código que roda no Worker

### Takeaway
A cobertura v8 do Vitest **não conta** o código que roda dentro de um Web Worker do navegador, e no modo navegador o provedor v8 só funciona em navegadores baseados em V8. Isso confirma o desenho do roteiro: a lógica fica no módulo puro, testado em Node, onde é contada normalmente, e o arquivo de entrada do Worker entra numa exclusão explícita, com o motivo ao lado.

### Cited Findings
- O provedor v8 "requires Javascript runtime that's implemented on top of V8 engine" (Chromium) e "Does not work on environments that don't use V8, such as Firefox or Bun". O Istanbul instrumenta o código e funciona em qualquer ambiente. "By default Vitest will show only files that were imported during test run". Para mostrar arquivos não importados, é preciso `coverage.include`, e as exceções vão em `coverage.exclude`. A página (v5.1.2) não fala de Workers. — [Vitest: Coverage](https://vitest.dev/guide/coverage)
- "Coverage collection for browser's Workers is not supported" (AriPerkkio, 10/01/2024). Em 13/04/2026: suporte a `node:worker_threads` planejado, mas "doesn't yet consider browser mode at all". — [vitest #4899](https://github.com/vitest-dev/vitest/issues/4899)
- Uma issue de 2026 cita um bug de cobertura no modo navegador ("1 empty file skipped"), resolvido segundo o relator no Vitest 5.0.4. Fonte só por resumo de busca. — [vitest #11549](https://github.com/vitest-dev/vitest/issues/11549)
- **Repositório:** o motor usa `coverage.include: ['src/**/*.ts']` com exclusões listadas (`libs/sim-engine/vitest.config.mts`). O roteiro manda excluir "a entrada do Worker, que só liga o `onmessage` a um módulo testado".

### Inferences
- **[estimativa]** Com `coverage.include: ['src/**/*.{ts,tsx}']` na app, o arquivo `*.worker.ts` aparece com 0% se não for excluído, porque nenhum teste em Node o importa. Ele deve ir para `coverage.exclude` com um comentário de uma linha. Se a entrada crescer além de ligar `onmessage`, a exclusão deixa de ser honesta. Uma regra de lint ou de revisão que limite a entrada a ~5 linhas ajuda.
- **[estimativa]** Mesmo o ponta a ponta do Playwright não soma cobertura. Os 90% da app vêm só dos testes Vitest (Node/jsdom), coerente com o ADR-0009.

## 6. Testar a cena pelo que ela desenha: `@react-three/test-renderer` e alternativas

### Takeaway
O `@react-three/test-renderer` continua mantido e alinhado ao R3F: 9.1.1 é o `latest` (2026-07-31), e já existe 10.0.0-beta.1 (2026-12-05), junto com o R3F 10 beta. Ele roda em Node, sem WebGL nem navegador, e monta o *scene graph* real do three.js. Isso permite conferir instâncias, posições e cores de um `InstancedMesh` lendo os objetos three. A alternativa para quando precisar de WebGL real é o Vitest em modo navegador renderizando o `<Canvas>` no Chromium, ou o Playwright, que não testam "por pixel" se o teste ler o estado da cena e não a imagem.

### Cited Findings
- **Versões (registro do npm):**
  - `@react-three/test-renderer`: `latest` 9.1.1 (2026-07-31), `beta` 10.0.0-beta.1 (2026-12-05) e `canary` 10.0.0-canary (2026-12-06). Peer `react ^19`, `three >=0.156`, `@react-three/fiber >=9.0.0`. ~202,6 mil downloads na semana de 09 a 15/12/2026.
  - `@react-three/fiber`: `latest` 9.8.2 (2026-10-14), `beta` 10.0.0-beta.1 (2026-12-05). Peer `react >=19 <19.4`.
  - — [npm registry: @react-three/test-renderer](https://registry.npmjs.org/@react-three/test-renderer); [npm registry: @react-three/fiber](https://registry.npmjs.org/@react-three/fiber); [api.npmjs.org downloads](https://api.npmjs.org/downloads/point/last-week/@react-three/test-renderer)
- **O que ele faz:**
  - O README diz que ele permite capturar o *scene graph* "without the need for webgl & browser" e roda em Node.
  - Por padrão, ele "won't create an actual `THREE.WebGLRenderer`" e "there will be no loop", mas o *scene graph* inteiro é renderizado.
  - API: `create(element, { width, height, …RenderProps })`, `scene`, `getInstance()`, `toTree()`, `toGraph()`, `fireEvent(instance, 'click' | 'onPointerUp', data)`, `advanceFrames(frames, delta)` (roda os `useFrame`), `update` e `unmount`.
  - — [README do test-renderer](https://raw.githubusercontent.com/pmndrs/react-three-fiber/master/packages/test-renderer/README.md); [API (rttr.md)](https://raw.githubusercontent.com/pmndrs/react-three-fiber/master/packages/test-renderer/markdown/rttr.md)
- A página de testes do R3F mostra `create`, `scene.children`, `allChildren` (inclui geometria e material), `fireEvent` e `props` do nó. Cita Jest e Jasmine como exemplos e não menciona o Vitest. — [R3F: Testing](https://r3f.docs.pmnd.rs/api/testing)
- **Contexto anterior:** as notas [front-end/3d.md](../front-end/3d.md), seção 5, já recomendavam o test-renderer para o nível de componente da cena.

### Inferences
- **[estimativa]** Para o sub-plano 3 ("uma instância por elemento, no lugar certo; gargalo marcado"), o caminho é:
  1. `create(<Scene … />)`;
  2. achar o `InstancedMesh` de cada tipo (`scene.findAll` por tipo ou `getInstance()`);
  3. conferir `count`, ler `getMatrixAt(i, m)` → posição e rotação, e `getColorAt(i, c)` → cor do gargalo e dos alertas.
  - É o estado que a cena desenha, sem pixel. Funciona porque os objetos three são reais em Node; matrizes e cores não precisam de WebGL. Não conferi `findAll` no `rttr.md` desta versão.
- **[estimativa]** Melhor ainda para a cobertura: o cálculo das matrizes e cores por elemento pode ser uma função pura, testada sem R3F. Assim o componente que só copia o *buffer* para o `InstancedMesh` entra na lista de exclusão "componentes que apenas desenham a cena 3D". O test-renderer fica para as poucas asserções de integração (contagem por tipo, clique seleciona).
- **[estimativa]** O test-renderer precisa de `react`, `three` e `@react-three/fiber` nas mesmas versões da app, e do ambiente `node` ou `jsdom` no Vitest. A doc não diz qual; o README diz Node. O peer `@react-three/fiber >=9.0.0` cobre o R3F 9.8.x do ADR-0012.
- **[estimativa]** Se o 1a migrar para o R3F 10 (hoje beta), o test-renderer 10 beta segue junto. Não conferi as mudanças de API da v10 do test-renderer.
- **[palpite]** Alternativa com WebGL real, só se algo não der para ver no *scene graph* (por exemplo a troca de câmera da vista de cima): Vitest em modo navegador com Chromium (SwiftShader pela flag padrão do Playwright) montando o `<Canvas>` e lendo o estado por uma ref ou pelo store Zustand. É mais lento e sem cobertura de Workers, mas com cobertura v8 do resto no Chromium.

### Gaps
- Não li a página da API de *test instance* (`find`, `findAll`, `findByProps`) desta versão, nem as notas da 10.0.0-beta.1.
- Não achei exemplo oficial com Vitest.

## 7. Riscos para o roteiro aprovado

### Inferences
- **[estimativa] Formato do Worker (1b):** com o `worker.format` padrão (`iife`), o dev e o build entregam artefatos de formatos diferentes. Fixar `format: 'es'` e deixar o ponta a ponta do build ser a prova, como o roteiro já prevê.
- **[estimativa] Dependência `@playwright/test` (1b):** o `@nx/playwright` tem peer `@playwright/test`, que o Takt não tem (só `playwright` 1.65.0). Entra no 1b, na mesma versão exata e respeitando a idade mínima de 7 dias.
- **[estimativa] Cancelamento (2):** a especificação não garante, de forma explícita, que nenhuma mensagem enfileirada chegue depois de `terminate()`. A conferência por *closure* do roteiro é necessária. Desligar o `onmessage` antes de encerrar fecha a janela.
- **[estimativa] Custo do resultado sem o log (2/4):** só o log é transferido; o resto (séries, `finalState`) é clonado no fio principal. Se a parte clonada for grande, a página trava ao receber. Medir o tamanho no 2.
- **[estimativa] Cobertura (1b):** a cobertura v8 não conta o código dentro do Worker, nem no modo navegador. O desenho "entrada mínima + módulo puro + exclusão explícita" do roteiro é o único que alcança 90% sem ferramenta nova.
- **[estimativa] WebGL no CI (1b/3):** o Chromium do Playwright já tem SwiftShader por padrão. Firefox headless no Linux não tem WebGL2 (relato de 10/2026), e o WebKit Linux tem atraso de quadro. Por isso só o Chromium em cada PR, e um teste de diagnóstico do renderer WebGL.
- **[palpite] Vite 8.x em evolução rápida:** de 8.3.5 a 8.4.4 em semanas, e o Rolldown de 1.2 a 1.5. Atualizar o Vite num PR próprio (ADR-0010) e rodar o ponta a ponta RN-SIM-001 a cada atualização, porque é ele que pega uma mudança de empacotamento ou de minificação no motor.
