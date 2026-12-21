# Workspace

> **Resumo.** Como o monorepo é montado hoje: projetos, versões fixadas, segurança da instalação, lint, testes, cobertura, mutação, hooks locais e CI. O porquê está nos ADRs [0001](../adr/0001-monorepo-nx-e-nomes.md), [0009](../adr/0009-estrategia-de-testes.md), [0010](../adr/0010-qualidade-e-ci.md) e [0011](../adr/0011-motor-de-simulacao-e-esquema.md); os comandos, no `CLAUDE.md`, seção "Commands".

Atualizado em 18/12/2026 (sub-plano 1b do marco 2: a `takt-web-app`, o lint e os testes dela, o Playwright no CI só com o Chromium). Antes: 16/12/2026 (Nx 24.1.1, Vite 8.4.2 e Playwright 1.65.2, com o Chromium 159; a medição D4 refeita no Linux com bits iguais). Antes: 16/12/2026 (sub-plano 9 do motor: o spec longo dos tetos, `limits.long.spec.ts`). Antes: 15/12/2026 (sub-plano 9 do motor: a medição dos tetos, o alvo `sim-engine:measure-limits` e `performance.now` liberado na medição e nos specs longos). Antes: 03/12/2026 (sub-plano 6b do motor: os specs longos `*.long.spec.ts`, o alvo `sim-engine:test-long` e o passo dele no noturno). Antes: 03/12/2026 (sub-plano 6b do motor: a mutação deixa de fora também o spec da literatura em regime). Antes: 02/12/2026 (`ws` 8.23.0 e o alerta do `cross-spawn` ignorado no audit até 05/12/2026). Antes: 01/12/2026 (sub-plano 6a do motor: a mutação deixa de fora também os specs da literatura e do resultado fixo; tempo-limite das propriedades). Antes: 30/11/2026 (config do Vitest só para a mutação, sem a planta de exemplo). Antes: 26/11/2026 (sub-plano 4 do motor: `applyScenario` pelo caminho próprio, fast-check, concorrência da Stryker). Criado pelo plano [Workspace Nx do marco 1](../plans/2026-11-03-workspace-nx.md), cujas notas de execução registram cada desvio.

## Estrutura

| Caminho | O que é |
| --- | --- |
| `libs/sim-engine` (`@takt/sim-engine`) | Motor de simulação; tags `type:lib`, `scope:shared`; do esquema, importa tipos e, pelo caminho `@takt/plant-schema/apply-scenario`, o `applyScenario` ([ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md)) |
| `libs/plant-schema` (`@takt/plant-schema`) | Esquema da planta; mesmas tags; nunca importa o motor |
| `apps/takt-web-app` (`@takt/takt-web-app`) | A app web, React Router 8 só de cliente; tags `type:app`, `scope:web`; importa o motor e o esquema. Como funciona: [takt-web-app.md](takt-web-app.md) |
| `eslint.config.mjs`, `vitest.config.mts`, `tsconfig.base.json`, `nx.json` | Configuração compartilhada na raiz |

As bibliotecas não têm build próprio: exportam `src/index.ts` e quem consome compila. Cada uma usa `erasableSyntaxOnly`, `lib: ["ES2025"]` sem `DOM` e `types: []`, então o `tsc` já recusa `document` ou `window`. A referência de projeto do motor para o esquema é mantida pelo `nx sync`, como as da app para as duas bibliotecas. A app é empacotada pelo Vite, que compila o motor e o esquema a partir do código-fonte.

**Plugins do Nx** (`nx.json`): `@nx/js/typescript` (`typecheck`), `@nx/eslint/plugin` (`lint`), `@nx/vitest` (`test`), `@nx/react/router-plugin` (`build` e `dev` da app) e `@nx/playwright/plugin` (`e2e` da app, que depende do `build` por `targetDefaults`).

**Nx sem daemon e sem Nx Cloud** (`useDaemonProcess: false`, `neverConnectToCloud: true`): o daemon do Nx 24 instala o `nx@latest` em segundo plano, fora do lockfile e da política do pnpm, só para avisar sobre configuração de agentes de IA.

## Versões e atualização

Toda dependência tem versão exata (`saveExact`), sem `^` nem `~`. Node 24.22.2 (`.nvmrc` e `engines`, com `engineStrict`), pnpm 12.16.0 (`packageManager`), TypeScript 6.0.3 (motivo no [guia, seção 4](code-style.md#4-typescript)).

Para atualizar uma dependência: um pull request só para isso, com a versão publicada há **pelo menos 7 dias**, lendo o que mudou e qualquer script de instalação novo (ADR-0010).

**Idade mínima de 7 dias** (`minimumReleaseAge: 10080`, em minutos), decidida pelo fundador em 03/11/2026; resolve o "Em aberto" do ADR-0010. Vale também para as actions do CI e a imagem do Semgrep. Gatilho de revisão: um incidente público em que o pacote malicioso ficou publicado por mais de 7 dias, ou o pnpm mudar o padrão.

**Exceções em vigor** (`minimumReleaseAgeExclude`): nenhuma. As do `semver@6.3.2` e do Nx 24.0.3 saíram em 18/11/2026, depois de completarem os 7 dias.

**Overrides em vigor** (`overrides`, aprovados pelo fundador):

| Override | Motivo | Remover quando |
| --- | --- | --- |
| `qs: 6.16.1` | O `typed-rest-client` 2.3.1, via Stryker 10.1.1, fixa o `qs` 6.15.1, com 4 alertas moderados do Dependabot; o Stryker só o usa no `stryker init` e no reporter do *dashboard*, que o Takt não usa (04/11/2026) | O Stryker depender do `typed-rest-client` 3 (`qs ^6.16.0`) |

Alertas abertos de propósito:
- `minimatch` 10.2.5, via ESLint. A única correção é a versão principal 11, que o ESLint ainda não aceita, e os padrões vêm só da nossa configuração. Fecha quando o ESLint aceitar o `minimatch` 11.
## Segurança da instalação (`pnpm-workspace.yaml`)

- `strictDepBuilds: true` com `allowBuilds`: um pacote com script de instalação faz a instalação falhar até ser decidido. `allowBuilds` substitui o `onlyBuiltDependencies` citado nos ADRs 0001 e 0010, removido no pnpm 11. Hoje os dois scripts conhecidos estão **negados**, depois de lidos: o do `nx` (atualiza o cliente do Nx Cloud) e o do `@swc/core` (faria `npm install @swc/wasm` por fora da política). Liberar um exige ler o script e anotar o motivo no pull request.
- `trustPolicy: no-downgrade`: recusa uma versão com evidência de publicação pior que a anterior.
- `blockExoticSubdeps: true`: dependência indireta só do registro, nunca de git ou URL.
- O CI instala com `--frozen-lockfile`.

## Lint

A raiz aplica os presets `strictTypeChecked` e `stylisticTypeChecked` do typescript-eslint, só em arquivos TypeScript, mais as regras da [seção 4 do guia](code-style.md#4-typescript): sem `enum`, sem `export default` (exceto em `*.config.*`), sem `console`, nomes de arquivo e pasta em *kebab-case* (`eslint-plugin-check-file`) e as fronteiras do Nx por tag. Cada biblioteca acrescenta as proibições dela no próprio `eslint.config.mjs`: o motor proíbe `Math.random`, `Date.now`, `new Date()`, `Date()`, `performance.now`, os acessos por `globalThis`, globais do navegador, React, Three.js, imports de valor do esquema (exceto o `applyScenario` pelo caminho próprio; specs e `src/tests/` podem importar valores) e, fora dos specs e de `src/tests/`, imports de `src/tests/` (os auxiliares de teste ficam fora do *build* e da mutação), as funções de `Math` que a especificação deixa aproximadas (`log`, `exp`, `pow`, trigonométricas e afins) e `**` sobre `number` (ADR-0014); o esquema proíbe importar o motor e os globais do navegador. A app acrescenta as regras de React (seção 9 do guia): todas as do `recommended` do `eslint-plugin-react-hooks` em `error`; `react-refresh/only-export-components`, com `clientLoader`, `HydrateFallback`, `ErrorBoundary` e `Layout` permitidos; `dangerouslySetInnerHTML` proibido; `export default` só nos módulos de rota (`app/root.tsx`, `app/routes.ts`, `app/routes/**`); `PascalCase` em componentes (`.tsx`) e em contextos (`...Context`); e, fora dos specs, nenhum import de `app/tests/`. O ESLint da app ignora `build`, `.react-router`, `test-results` e `playwright-report`, porque não lê o `.gitignore`. O `projectService` da raiz tem `allowDefaultProject: ['vitest.config.mts']`, porque o config de Vitest da raiz não está em nenhum `tsconfig` e o lint-staged o linta.

**Uma regra redefinida num projeto substitui as opções da raiz.** Por isso a raiz exporta `noEnum` e `browserGlobals`, e o motor repete `noEnum` na própria lista de `no-restricted-syntax`.

**Testes de conformidade** (`libs/*/src/lint-conformance.spec.ts` e `apps/takt-web-app/app/lint-conformance.spec.ts`): rodam o ESLint de verdade, com a configuração real, sobre trechos de código, e verificam a regra e a linha de cada erro, com controles positivos para a configuração não bloquear tudo. Desligam a informação de tipos (`disableTypeChecked`) porque o arquivo verificado não existe no disco e nenhuma regra testada precisa de tipos. Mudar o `eslint.config.mjs` da raiz invalida o cache desses testes; atualizar só o ESLint ou um plugin, não (o CI não usa cache remoto). O `describe` de cada um tem tempo-limite de 30 s, e não os 5 s padrão do Vitest: o primeiro teste carrega o ESLint, o que leva ~1,7 s com a máquina livre e passou de 5 s quatro vezes em 05/11/2026, com a máquina ocupada (testes junto com lint e tipos, e no teste inicial da Stryker).

## Testes, cobertura e mutação

- **Vitest** em cada projeto, `vitest run`. Nas bibliotecas, cobertura v8 sobre `src/**/*.ts`, sem os `*.spec.ts`; na app, sobre `app/**/*.{ts,tsx}`, com as exclusões listadas no [takt-web-app.md](takt-web-app.md#testes). Mínimo de **90% de linhas e de ramificações** em todos. As metas só são conferidas com `--coverage`.
- **App em dois projetos do Vitest:** Node (`*.spec.ts(x)`) e modo navegador no Chromium *headless* (`*.browser.spec.tsx`, componentes, com `@vitest/browser-playwright` e `vitest-browser-react`). A cobertura dos dois sai somada num relatório só, e o mínimo vale sobre a soma (conferido no sub-plano 1b com uma sonda: um ramo coberto em cada projeto deu 100%). A cena 3D é testada em Node pelo `@react-three/test-renderer`.
- **Ponta a ponta** com o Playwright (`@playwright/test` 1.65.2), só na app: `pnpm nx e2e takt-web-app` faz o build e roda `e2e/*.e2e.ts` contra `vite preview` na porta 4300. Os navegadores (decisão de 16/12/2026, que fecha o "Em aberto" do ADR-0009 sobre quais navegadores rodam em cada pull request): **só o Chromium**, no CI de cada PR, tanto nos testes de componente quanto no ponta a ponta, e nenhum outro no noturno por enquanto; o Firefox *headless* no Linux não tem WebGL2 (pesquisa [Pilha do marco 2](../research/pilha-do-marco-2.md), seção 5). É fácil de reverter, por isso não virou registro. O CI instala só o `chromium-headless-shell` (`playwright install --with-deps --only-shell chromium`); estimativa a confirmar no CI do PR do 1b: os testes sem janela usam esse binário.
- **Specs longos** (`*.long.spec.ts`, sub-plano 6b): ficam fora do `nx test`, do CI de PR e da mutação, porque o `vitest.config.mts` do motor os exclui (e a mutação herda a exclusão), e rodam só no alvo `pnpm nx run sim-engine:test-long`, pelo `libs/sim-engine/vitest.long.config.mts`, que entra no CI noturno. Esse config copia o `test` da base e troca `include` por `src/**/*.long.spec.ts` e `exclude` pelo padrão do Vitest, sem o `mergeConfig`, que concatena listas e manteria a exclusão da base; o `coverage` herdado só valeria com `--coverage`, que o alvo não passa. `testTimeout` de 9 min, o dobro do teste mais lento medido, arredondado ao minuto; a medir no runner do noturno depois do merge do sub-plano 6b. O config está no `include` do `tsconfig.spec.json`, como os outros. Hoje só o motor tem specs longos: `src/modes/literature-steady-state.long.spec.ts`, cujo alvo levou 4 min 31 s em 03/12/2026 na máquina do fundador (M/M/1 em 4 s; cobertura do IC em 200 sementes em 265 s), e, desde o sub-plano 9, `src/modes/limits.long.spec.ts` (tempo e memória no teto de eventos padrão, cerca de 23 s); os dois levaram 5 min 25 s em 16/12/2026.
- **Propriedades** com `fast-check` 4.10.3 (raiz, `devDependencies`), sempre com `seed` e `numRuns` fixos (ADR-0009).
- **JSON Schema da planta** (`libs/plant-schema/plant.schema.v1.json`, ADR-0008 item 10): gerado pelo `z.toJSONSchema` e conferido pelo teste `src/json-schema.spec.ts` com o `toMatchFileSnapshot` do Vitest. Com `CI` definido, o Vitest não grava o arquivo e o teste falha se ele estiver velho ou faltar (conferido em 25/11/2026 com `CI=true`); para regenerar depois de mudar o esquema, `pnpm nx test plant-schema -- -u`, e revisar o diff. O arquivo fica no `.prettierignore`, para o Prettier não mudar o que o teste compara.
- **Stryker** só no motor (`pnpm nx run sim-engine:mutate`), com `break: 80`. Três contornos, comentados em `libs/sim-engine/stryker.config.mjs`: roda **da raiz**, porque um sandbox só da pasta do motor quebra os caminhos para `tsconfig.base.json` e para o ESLint da raiz; os plugins são listados pelo nome, porque com pnpm o padrão `@stryker-mutator/*` não os encontra; `vitest.related: false`, para rodar também testes que não importam código. E `concurrency: 4`: com o padrão (núcleos − 1, 11 processos na máquina do fundador), as propriedades das replicações passaram dos 5 s do Vitest no teste inicial da mutação (26/11/2026); isoladas, levam menos de 1 s. A Stryker usa o `libs/sim-engine/vitest.mutation.config.mts`, que estende o `vitest.config.mts` e deixa de fora quatro specs, que continuam no `nx test` e no CI:
  - `src/replication/demo-line.spec.ts`, que confere a planta de exemplo do produto: são 30 replicações de 8 h por cenário, sobre quase toda a replicação, e ele rodava para cada mutante sobrevivente. Sem ele, a rodada completa caiu de 130 para 37 min (30/11/2026), sem sobrevivente novo além de um equivalente já conhecido (`sim-engine.md`, "Mutação (sub-plano 5)");
  - `src/modes/literature-shift.spec.ts` (sub-plano 6a), que roda milhares de replicações do M/M/1 sobre código que os testes unitários já cobrem;
  - `src/modes/literature-steady-state.spec.ts` (sub-plano 6b), que roda replicações longas em regime estável (M/M/1, disponibilidade, linhas fixas) sobre código que os testes unitários já cobrem;
  - `src/modes/golden-run.spec.ts` (sub-plano 6a), o resultado fixo por versão, que mataria quase todo mutante do motor e esconderia testes fracos, quando a mutação existe para provar que os testes com o nome da regra verificam algo (ADR-0009).

  Se um desses arquivos mudar de nome ou de pasta, o config lança erro, para a exclusão não deixar de valer em silêncio. O arquivo está no `include` do `tsconfig.spec.json`, como o `vitest.measure.config.mts`, e importa o config base como `./vitest.config.mjs`, porque o TypeScript recusa a extensão `.mts` num import. Relatório em `reports/mutation/sim-engine.html`. As propriedades das replicações (`replication properties`) e a do `run` (`RN-SIM-001: two runs of the same plant give identical results`) também têm `timeout: 30_000` desde o sub-plano 6a: fora da Stryker levam até 0,5 s, mas no teste inicial da mutação completa, com a cobertura por teste, passaram dos 5 s (01/12/2026; a causa não foi isolada: tirar a propriedade nova do `run` e devolver o resultado fixo à mutação não mudou nada). Os testes de momentos das distribuições (10⁵ amostras: `exponential`, `triangular`, `truncated normal`) têm `describe(..., { timeout: 30_000 }, ...)`: fora do Stryker levam menos de 1 s, mas no teste inicial da mutação, com a cobertura por teste instrumentando o laço e os arquivos em paralelo, passaram dos 5 s padrão (medido em 18/11/2026, quando os testes do `exp` aumentaram a carga).

## Medição de `log` e `exp` entre motores (D4)

Fora do `test` comum, para decidir a D4 ([plano](../plans/2026-11-18-motor-d4-log-exp.md)):

- **Ferramentas:** `playwright` 1.65.2 e `@vitest/browser-playwright` 5.0.5, exatos. Os navegadores do Playwright (Chromium 159, Firefox 159, WebKit 27.2; o Chromium 158 da medição de 18/11/2026 veio com o 1.65.0) são baixados por `pnpm exec playwright install chromium firefox webkit` para `~/.cache/ms-playwright`; no Linux eles precisam de bibliotecas do sistema, instaladas uma vez com `sudo env "PATH=$PATH" pnpm exec playwright install-deps chromium firefox webkit`.
- **Rodar:** `pnpm nx run sim-engine:measure-math` usa `libs/sim-engine/vitest.measure.config.mts`, com o projeto `node` e o projeto `browser` (as três instâncias); `-- --project node` roda só um. Cada ambiente grava `libs/sim-engine/test-output/math-measurement/<motor>-<plataforma>.json` (pasta `test-output`, ignorada pelo git). O navegador grava pelo `server.commands.writeFile` do Vitest, que só escreve dentro da raiz do projeto e é permitido por padrão porque o servidor não fica exposto na rede (`api.allowWrite`).
- **Comparar:** `python3 -I libs/sim-engine/measurements/math/compare.py libs/sim-engine/test-output/math-measurement` imprime as tabelas em Markdown: por ambiente, no fixture, as diferenças contra o fdlibm e contra o valor correto; em cada conjunto, os grupos de ambientes com bits iguais e as diferenças entre cada par de grupos. Cada medição grava o *digest* (FNV-1a) das entradas do fixture, e o script recusa a que foi feita contra outra versão dele.
- **Lint:** `measurements/**` pode usar globais do navegador (`navigator.userAgent`), porque não é código do motor.
- **No CI** (`.github/workflows/math-measurement.yml`): quando uma mudança em `libs/sim-engine/**`, no `pnpm-lock.yaml` ou no próprio workflow chega à `main`, e quando disparado à mão (`gh workflow run math-measurement.yml`). Mede o Node e os três navegadores em `ubuntu-latest`, `macos-15` e `windows-latest`, guarda os resultados como artefatos por 30 dias e, no job `compare`, publica as tabelas no resumo da execução e falha se `uniforms`, `fdlibm.*` (o `log` e o `exp` próprios) ou `draws.*` (os sorteios do motor) diferirem entre ambientes (`--require-identical`). O passo declara `shell: bash` para rodar com `pipefail`: sem ele, o `| tee` que publica o resumo esconderia a falha. Não roda nos pull requests. Os executores são gratuitos porque o repositório é público.

## Medição dos tetos (sub-plano 9)

Fora do `test` comum, para dar valores aos tetos de segurança ([sim-engine.md](sim-engine.md), "Tetos medidos"):

- **Rodar:** `pnpm nx run sim-engine:measure-limits` usa `libs/sim-engine/vitest.limits.config.mts`. O alvo roda o projeto `node` e depois o projeto `browser`, em dois comandos, e o config desliga o paralelismo entre arquivos e instâncias (`fileParallelism: false`, `maxWorkers: 1`): lado a lado, os ambientes se atrasam e os tempos deixam de medir o motor. Leva cerca de 12 min nesta máquina. Para medir um ambiente só, chame o Vitest direto: `pnpm exec vitest run --config libs/sim-engine/vitest.limits.config.mts --project node` (ou `--project browser`, as três instâncias em série). Cada ambiente grava `libs/sim-engine/test-output/limits-measurement/<motor>-<plataforma>.json` e confere que os passos de cada execução são os de `measurements/limits/expected-steps.ts`. O navegador lê a planta de exemplo pelo `server.commands.readFile` do Vitest.
- **Calcular:** `python3 -I libs/sim-engine/measurements/limits/compute_limits.py libs/sim-engine/test-output/limits-measurement` imprime as taxas, os bytes e os padrões pelas fórmulas do plano.
- **Lint:** `measurements/**` e `src/**/*.long.spec.ts` podem usar `performance.now`, porque medem o motor por fora; `Date.now` e `Math.random` continuam proibidos.
- O `measure-math` passou a incluir só `measurements/math/`.

## Hooks locais (husky)

O `pnpm install` ativa os hooks (script `prepare`, que grava `core.hooksPath = .husky/_` no `.git/config`).

| Hook | O que faz |
| --- | --- |
| `pre-commit` | Falha se o `gitleaks` não estiver instalado; roda o lint-staged (Prettier e `eslint --max-warnings=0 --no-warn-ignored` nos arquivos preparados) e `gitleaks git --pre-commit --staged --redact` |
| `commit-msg` | commitlint: Conventional Commits; escopo opcional, mas só `sim-engine`, `plant-schema`, `takt-web-app`, `takt-core-api`, `docs`, `repo` ou `ci`; linhas do corpo com até 100 caracteres |
| `pre-push` | Recusa push direto para `refs/heads/main` |

O Prettier ignora `*.md`, `.claude/`, o lockfile e as saídas de build, cobertura e mutação, inclusive as da app (`build`, `.react-router`, `test-results`, `playwright-report`).

**Instalar o gitleaks 8.30.1** (fora do npm): baixar `gitleaks_8.30.1_linux_x64.tar.gz` (ou `darwin_arm64`, `windows_x64.zip`) e `gitleaks_8.30.1_checksums.txt` do [release oficial](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1), conferir com `sha256sum --check --ignore-missing gitleaks_8.30.1_checksums.txt` e colocar o binário num diretório do PATH (por exemplo `~/.local/bin`). Uma interface gráfica do git que não carrega esse PATH faz o `pre-commit` falhar com a mensagem do gitleaks.

## CI (GitHub Actions)

| Workflow | Quando | O que faz |
| --- | --- | --- |
| `ci.yml`, job `checks` | Pull request para a `main` | Instalação congelada; `nx affected -t lint typecheck build`; o Chromium do Playwright (`--only-shell`); testes com cobertura em todos os projetos, inclusive os de componente da app no Chromium; `nx run-many -t e2e`; `pnpm audit --audit-level high` |
| `ci.yml`, job `gitleaks` | Idem | `gitleaks-action` com o gitleaks 8.30.1, sem comentários no pull request |
| `ci.yml`, job `semgrep` | Idem | `semgrep scan --config p/default --metrics=off --error` no container oficial |
| `nightly.yml` | 06:00 UTC e manual | Se a `main` mudou desde a última execução bem-sucedida na `main`: o Chromium do Playwright, testes com cobertura, mutação e os specs longos do motor (`sim-engine:test-long`, depois da mutação, para uma falha deles não a impedir), sempre na `main` |

- Permissões só de leitura: `contents: read`; `pull-requests: read` no job do gitleaks (lê os commits do pull request num repositório privado); `actions: read` no noturno (consulta execuções anteriores). Nenhum `checkout` guarda o token (`persist-credentials: false`).
- Toda action é fixada pelo hash do commit, com a tag num comentário; a imagem do Semgrep, pelo *digest*. Atualizar uma action segue a regra das dependências: release com 7 dias, hash conferido com `gh api repos/<dono>/<repo>/git/ref/tags/<tag>` (tag anotada: abrir com `git/tags/<sha>`).
- No GitHub (*Settings → Code security*, feito à mão pelo fundador): alertas do Dependabot ligados, só como aviso; atualizações automáticas desligadas (ADR-0010).
