# Versões e compatibilidade da pilha do front-end para o marco 2 (`takt-web-app`), estado em dezembro de 2026

> Convenções destas notas: **Cited Findings** são fatos com fonte. Em **Inferences**, cada item vem marcado como **[estimativa]** (deduzida dos fatos citados) ou **[palpite]** (opinião ou extrapolação sem base direta). Todas as fontes foram acessadas em **2026-12-16**. Versões, datas e *peer dependencies* vêm do JSON público do registro (`https://registry.npmjs.org/<pacote>`); downloads vêm de `https://api.npmjs.org/downloads/point/last-week/<pacote>` (semana de 2026-12-09 a 2026-12-15); alertas vêm da API do GitHub Advisory Database (`https://api.github.com/advisories?ecosystem=npm&affects=<pacote>`) e do endpoint de alertas do npm (`/-/npm/v1/security/advisories/bulk`). As idades foram calculadas em **2026-12-16 16:06 UTC**. "Elegível" quer dizer publicada há pelo menos 7 dias, o `minimumReleaseAge: 10080` do `pnpm-workspace.yaml`.
>
> Base de comparação: [ADR-0012](../../../adr/0012-front-end.md) (20/10/2026) e as notas em [`front-end/`](../front-end/). Nada foi instalado nem construído; os pacotes `@nx/react` e `@nx/vite` foram só baixados e lidos (tarball do registro).

## 1. Versões atuais, datas, regra dos 7 dias e *peers*

### Takeaway
Nenhum pacote da pilha do ADR-0012 mudou de versão maior desde outubro. React continua em 19.3.1, R3F em 9.8.2 e drei em 10.7.9, todos elegíveis. Quatro pacotes têm o `latest` com menos de 7 dias e exigem fixar a versão anterior por enquanto: Vite 8.4.4, React Router 8.5.4 (fica elegível no fim do dia 16/12), Playwright 1.66.0 e use-intl 4.16.2. O Nx fixado no repositório (24.0.3) está uma *minor* atrás do `latest` (24.1.1).

### Cited Findings

| Pacote | `latest` (publicação) | Idade | Mais nova elegível | *Peers* principais do `latest` |
|---|---|---|---|---|
| `react` / `react-dom` | 19.3.1 (2026-10-14) | 63 d | 19.3.1 | `react-dom` → `react ^19.3.1` |
| `vite` | 8.4.4 (2026-12-15) | 1 d | **8.4.2** (2026-12-08) | `esbuild ^0.27 \|\| ^0.28` (opcional); Node `^20.19 \|\| >=22.12` |
| `react-router` | 8.5.4 (2026-12-09 19:28 UTC) | 6,9 d | **8.5.3** (2026-11-24) | `react >=19.2.7`, `react-dom >=19.2.7`; Node `>=22.22.0` |
| `@react-router/dev` | 8.5.4 (2026-12-09 19:25 UTC) | 6,9 d | **8.5.3** | `vite ^7 \|\| ^8`, `typescript ^5.1 \|\| ^6 \|\| ^7` (opcional), `react-router ^8.5.4` |
| `@react-router/node` | 8.5.4 (2026-12-09) | 6,9 d | **8.5.3** | `react-router` exato |
| `@react-three/fiber` | 9.8.2 (2026-10-14) | 63 d | 9.8.2 | `react >=19 <19.4`, `react-dom >=19 <19.4`, `three >=0.156` |
| `@react-three/drei` | 10.7.9 (2026-09-25) | 82 d | 10.7.9 | `@react-three/fiber ^9.0.0`, `react ^19`, `three >=0.159` |
| `three` | **0.187.0** (2026-10-30) | 47 d | 0.187.0 | — |
| `@react-three/test-renderer` | 9.1.1 (2026-07-31) | 138 d | 9.1.1 | `react ^19.0.0`, `@react-three/fiber >=9.0.0`, `three >=0.156` |
| `zustand` | 5.1.0 (2026-11-06) | 40 d | 5.1.0 | `react >=18` (opcional) |
| `@tanstack/react-query` | 5.108.7 (2026-12-08) | 8,3 d | 5.108.7 | `react ^18 \|\| ^19` |
| `idb` | 8.0.4 (2026-10-06) | 71 d | 8.0.4 | — |
| `@base-ui/react` | 1.9.0 (2026-10-09) | 68 d | 1.9.0 | `react ^17 \|\| ^18 \|\| ^19` |
| `shadcn` (CLI) | 4.24.1 (2026-12-04) | 12 d | 4.24.1 | — (Node `>=20.18.1`) |
| `tailwindcss` / `@tailwindcss/vite` | 4.3.5 (2026-11-06) | 40 d | 4.3.5 | `@tailwindcss/vite` → `vite ^5.2 \|\| ^6 \|\| ^7 \|\| ^8` |
| `use-intl` | 4.16.2 (2026-12-10 09:17 UTC) | 6,3 d | **4.16.1** (2026-12-08) | `react ^17 \|\| ^18 \|\| ^19` |
| `echarts` | 6.1.0 (2026-05-19) | 211 d | 6.1.0 | — |
| `echarts-for-react` | 3.1.0 (2026-11-17) | 29 d | 3.1.0 | `react ^15 \|\| >=16`, `echarts ^3 … ^6` |
| `recharts` | 3.11.3 (2026-11-29) | 17 d | 3.11.3 | `react ^16.8 … ^19`, `react-is` |
| `@testing-library/react` | 16.3.3 (2026-08-27) | 111 d | 16.3.3 | `react ^18 \|\| ^19`, `@testing-library/dom ^10` |
| `@testing-library/dom` | 10.4.2 (2026-09-13) | 94 d | 10.4.2 | — |
| `@vitejs/plugin-react` | 6.3.1 (2026-12-02) | 14 d | 6.3.1 | `vite ^8.0.0` (só Vite 8) |
| `nx`, `@nx/react`, `@nx/vite`, `@nx/vitest`, `@nx/playwright` | 24.1.1 (2026-12-03) | 12,7 d | 24.1.1 | ver seção 3 |
| `vitest` | 5.1.2 (2026-11-25) | 21 d | 5.1.2 | `vite ^6.4 \|\| ^7 \|\| ^8`; Node `^22.12 \|\| ^24 \|\| >=26` |
| `playwright` / `@playwright/test` | 1.66.0 (2026-12-10) | 5,8 d | **1.65.2** (2026-12-01) | Node `>=20` |
| `typescript` | 7.0.2 (2026-07-08) | 161 d | 7.0.2 | — (o repositório fixa 6.0.3) |
| `@types/react` | 19.3.4 (2026-12-14) | 2 d | 19.3.3 (2026-11-25) | — |
| `@types/three` | 0.187.0 (2026-10-30) | 47 d | 0.187.0 | — |

— [npm registry](https://registry.npmjs.org/) (um JSON por pacote, por exemplo [react](https://registry.npmjs.org/react), [@react-three/fiber](https://registry.npmjs.org/@react-three%2Ffiber), [react-router](https://registry.npmjs.org/react-router), [vite](https://registry.npmjs.org/vite))

- Versões fixadas hoje no repositório (`package.json` da raiz): `nx` e `@nx/*` 24.0.3 (publicados em 2026-10-30), `vite` 8.3.5 (2026-10-21), `vitest` 5.0.5, `playwright` 1.65.0, `typescript` 6.0.3. — `package.json` do repositório
- Downloads na semana de 2026-12-09 a 12-15: `@testing-library/react` 109,4 M; `zustand` 104,1 M; `@tanstack/react-query` 99,8 M; `react-router` 85,8 M; `recharts` 73,5 M; `three` 44,3 M; `idb` 42,4 M; `@base-ui/react` 35,9 M; `@tanstack/react-router` 35,0 M; `react-i18next` 30,7 M; `shadcn` 19,3 M; `echarts` 12,3 M; `use-intl` 11,3 M; `@react-three/fiber` 9,7 M; `@react-three/drei` 6,4 M; `echarts-for-react` 2,3 M; `@react-three/test-renderer` 0,2 M. — [api.npmjs.org downloads](https://api.npmjs.org/downloads/point/last-week/react-router) (uma consulta por pacote)

### Inferences
- **[estimativa]** Versões a fixar se o marco 2 começar hoje: React 19.3.1, Vite 8.4.2, React Router e `@react-router/*` 8.5.3 (ou 8.5.4 a partir de 2026-12-16 19:28 UTC), R3F 9.8.2, drei 10.7.9, three 0.186.1 ou 0.187.0 (ver seção 2), Zustand 5.1.0, TanStack Query 5.108.7, idb 8.0.4, `@base-ui/react` 1.9.0, Tailwind 4.3.5, use-intl 4.16.1, ECharts 6.1.0, `@testing-library/react` 16.3.3, Playwright 1.65.2.
- **[estimativa]** O `minimumReleaseAge` do pnpm também vale para dependências transitivas (não reverifiquei na documentação do pnpm nesta sessão). Um pacote elegível pode puxar uma dependência nova demais; o `pnpm install` acusaria isso.
- **[estimativa]** O `@react-three/test-renderer` tem uma versão `11.0.0` de 2022 marcada como "Major was released in error with no changes". Ela não é o `latest`, mas um intervalo como `>=9` a pegaria. Fixar a versão exata (o repositório já usa `saveExact`) evita o problema.

## 2. React Three Fiber 10, drei e React 19.4

### Takeaway
O R3F 10 **não está estável**: saiu o primeiro beta (`10.0.0-beta.1`, 05/12/2026). A linha estável continua sendo a 9.8.2, que aceita `react >=19 <19.4`. Hoje isso não limita nada, porque o React mais novo é o 19.3.1 e não existe 19.4. O beta do R3F 10 também exige `react <19.4` e `three >=0.185`. A drei 10 só funciona com o R3F 9; a drei 11 (ainda alpha) exige o R3F 10.

### Cited Findings
- `@react-three/fiber`: `latest` 9.8.2 (2026-10-14); tag `beta` 10.0.0-beta.1 (2026-12-05); tag `alpha` 10.0.0-alpha.6 (2026-10-17); `canary` 10.0.0-canary.5818c9e (2026-12-06). *Peers* do 10.0.0-beta.1: `react >=19.0 <19.4`, `react-dom >=19.0 <19.4`, `three >=0.185.0`. — [npm registry: @react-three/fiber](https://registry.npmjs.org/@react-three%2Ffiber)
- `react`: `latest` 19.3.1 (2026-10-14); o canal `canary` ainda publica `19.3.0-canary-…` (2026-12-15). Não há versão 19.4 publicada, nem estável nem pré-lançamento. — [npm registry: react](https://registry.npmjs.org/react)
- Notas do **v10.0.0-beta.1** (2026-12-05, marcado como *prerelease*): "The first beta. Install with npm install @react-three/fiber@beta."
  - Os pontos de entrada `@react-three/fiber/webgpu` e `@react-three/test-renderer/webgpu` foram removidos; importar de `@react-three/fiber` já renderiza com WebGPU.
  - `@react-three/test-renderer` passa a exportar `mockWebGPU` e `unmockWebGPU`.
  - Correções de vazamento de memória ao desmontar o último `<Canvas>`.
  - — [R3F v10.0.0-beta.1](https://github.com/pmndrs/react-three-fiber/releases/tag/v10.0.0-beta.1)
- Notas do **v10.0.0-alpha.6** (2026-10-17):
  - "The new Renderer (WebGPURenderer) is the default"; ele pode "fall back to WebGL2".
  - Quem usa GLSL próprio ou bibliotecas baseadas em GLSL troca o import para `@react-three/fiber/legacy` (só `WebGLRenderer`).
  - "R3F's core no longer imports three.js at all"; cada renderizador fica num módulo próprio.
  - — [R3F v10.0.0-alpha.6](https://github.com/pmndrs/react-three-fiber/releases/tag/v10.0.0-alpha.6)
- **v9.8.0** (2026-09-22): "R3F is now compatible with React 19.3.0. We don't fully support all of the new APIs". **v9.8.2** (2026-10-15): correções de vazamento em *portals*, `frameloop="demand"` e tipos JSX, algumas trazidas da v10. — [R3F releases](https://github.com/pmndrs/react-three-fiber/releases)
- `@react-three/drei`: `latest` 10.7.9 (2026-09-25), *peer* `@react-three/fiber ^9.0.0`. Tag `alpha` 11.0.0-alpha.8 (2026-12-03), com *peers* `@react-three/fiber >=10.0.0-alpha.6`, `react >=19.0 <19.4`, `three >=0.185`. — [npm registry: @react-three/drei](https://registry.npmjs.org/@react-three%2Fdrei)
- O PR da drei que passa a desenvolver e testar contra o three 0.187 foi incorporado em 2026-12-06 no ramo `v11-working`, não na linha 10.x: "Moves `three` and `@types/three` from 0.185 to 0.187 in drei's dev dependencies". — [pmndrs/drei#2921](https://github.com/pmndrs/drei/pull/2921)
- `three` 0.187.0 saiu em 2026-10-30, depois da drei 10.7.9. — [npm registry: three](https://registry.npmjs.org/three)
- Na busca por issues desde 2026-10-01, nenhuma issue no repositório do R3F menciona React 19.4. — [GitHub search: pmndrs/react-three-fiber "React 19.4"](https://github.com/pmndrs/react-three-fiber/issues?q=React+19.4)
- Repositório do R3F: 34.440 estrelas, 22 issues abertas, último *push* em 2026-12-08. — [GitHub API: react-three-fiber](https://api.github.com/repos/pmndrs/react-three-fiber)

### Inferences
- **[estimativa]** A decisão 3 do ADR-0012 continua válida: R3F 9 + drei 10 com `WebGLRenderer`. Migrar para a v10 agora significaria adotar um beta e abrir mão da drei 10, que não aceita o R3F 10.
- **[estimativa]** A trava `<19.4` não pesa no marco 2: não há React 19.4. Ela só passa a pesar quando o 19.4 sair, e também vale no beta do R3F 10.
- **[estimativa]** A drei 10.7.9 aceita o three 0.187 pelo *peer* (`>=0.159`), mas os mantenedores só testaram o 0.187 no ramo da v11. Para a cena do marco 2, que usa poucos componentes da drei, há duas opções: fixar o three 0.186.1 (combinação que existia quando a drei 10.7.9 saiu) ou usar o 0.187.0 e cobrir a combinação com o teste de ponta a ponta.
- **[palpite]** Com o primeiro beta em dezembro, a v10 estável deve sair no 1º semestre de 2027. Não há data oficial.

## 3. Nx 24 com Vite 8, React Router 8 (modo *framework*) e Vitest 5

### Takeaway
O Nx 24.0.3 aceita Vite 8 e Vitest 5 pelos *peers*, e o `@nx/vite` 24.0.3 já gera projetos com Vite `^8.0.0` e `@vitejs/plugin-react` `^6.0.0`. **O gerador de app com React Router (`nx g @nx/react:app --use-react-router`) ainda instala React Router `^7.14.2`, com modelo SSR (`ssr: true`), `@react-router/serve` e `isbot`**, tanto no 24.0.3 quanto no 24.1.1. O plugin inferido `@nx/react/router-plugin` não depende da versão: roda `react-router build` e `react-router dev`, e omite o alvo `start` quando `ssr: false`. Não achei issue aberta no Nx sobre React Router 8. Na prática, o app do marco 2 pode ser gerado e depois ajustado à mão (React Router 8.5.x, `ssr: false`, sem `@react-router/serve`), ou criado à mão desde o início.

### Cited Findings
- *Peers* das versões 24.0.3 (fixadas no repositório, 2026-10-30):
  - `@nx/vite`: `vite ^5 || ^6 || ^7 || ^8`.
  - `@nx/vitest`: `vitest ^3 || ^4 || ^5` e `vite ^5 … ^8`.
  - `@nx/react`: `react >=18.0.0 <20.0.0`.
  - `@nx/playwright`: `@playwright/test ^1.36.0`.
  - No 24.1.1, `@nx/react` e `@nx/vite` também declaram `typescript ^5.8.0 || ^6.0.0` (opcional).
  - — [npm registry: @nx/vite](https://registry.npmjs.org/@nx%2Fvite); [@nx/vitest](https://registry.npmjs.org/@nx%2Fvitest); [@nx/react](https://registry.npmjs.org/@nx%2Freact); [@nx/playwright](https://registry.npmjs.org/@nx%2Fplaywright)
- `nx` `latest` é 24.1.1 (2026-12-03); `next` é 24.2.0-beta.6 (2026-12-12); a linha 23 recebeu 23.3.3 (2026-11-21). — [npm registry: nx](https://registry.npmjs.org/nx)
- Código do `@nx/react` 24.0.3 e 24.1.1 (`dist/src/utils/versions.js` no tarball do registro):
  - `reactRouterVersion = '^7.14.2'`, `reactVersion = '^19.0.0'`, `testingLibraryReactVersion = '16.3.0'`.
  - O gerador instala `react-router`, `@react-router/node`, `@react-router/serve` (todos com essa versão), `isbot` e `@react-router/dev`.
  - O modelo `react-router-ssr/common/react-router.config.ts` traz `ssr: true`.
  - O `vite.config` gerado usa `!process.env.VITEST && reactRouter()`.
  - A função `reactRouterSupportsVite8` aceita `major > 7`. O comentário diz que "@react-router/dev < 7.14.0 caps its Vite peer dep at ^7, so fall back to Vite 7".
  - — [tarball @nx/react 24.0.3](https://registry.npmjs.org/@nx/react/-/react-24.0.3.tgz); [tarball @nx/react 24.1.1](https://registry.npmjs.org/@nx/react/-/react-24.1.1.tgz)
- Código do `@nx/vite` 24.0.3:
  - `viteVersion = '^8.0.0'`, `vitePluginReactVersion = '^6.0.0'` e `vitePluginReactV4Version = '^4.2.0'`, com o comentário "@vitejs/plugin-react v6 requires Vite 8+, use v4 for older versions".
  - O `init` volta para Vite 7 quando encontra um esbuild instalado incompatível com o Vite 8.
  - — [tarball @nx/vite 24.0.3](https://registry.npmjs.org/@nx/vite/-/vite-24.0.3.tgz)
- `@nx/react/router-plugin` (mesmo tarball, `dist/src/plugins/router-plugin.js`):
  - Detecta `react-router.config.{ts,js,…}`.
  - Infere `build` (`react-router build`, saída padrão `build/client`) e `dev` (`react-router dev`).
  - Só cria `start` quando `ssr` não é `false`.
- Documentação do Nx sobre React Router:
  - Gerador: `nx g @nx/react:app apps/happynrwl --routing --use-react-router`.
  - "The `start` task is omitted when the React Router configuration sets `ssr: false`."
  - O `typecheck` vem do `@nx/js/typescript`.
  - A página não diz qual versão do React Router é usada.
  - — [Nx: React Router](https://nx.dev/docs/kb/react-router)
- Changelog do Nx 24.1.0 (2026-11-26) e 24.0.7 (2026-11-25):
  - "react: avoid duplicate React Router type generation" ([#37871](https://github.com/nrwl/nx/pull/37871)).
  - "testing: resolve type errors in generated Playwright e2e projects" ([#37552](https://github.com/nrwl/nx/pull/37552)), só no 24.1.0.
  - "eslint and vitest targets run from the workspace root" ([#37754](https://github.com/nrwl/nx/pull/37754)), só no 24.1.0.
  - — [Nx 24.1.0](https://github.com/nrwl/nx/releases/tag/24.1.0); [Nx 24.0.7](https://github.com/nrwl/nx/releases/tag/24.0.7)
- O Nx 24.2.0-beta.5 (2026-12-11) traz "conformance: write esbuild 0.27 so installs work next to vite 8" e "vitest: move happy-dom to 21.0.4 to fix two high advisories". — [Nx 24.2.0-beta.5](https://github.com/nrwl/nx/releases/tag/24.2.0-beta.5)
- A busca por issues do `nrwl/nx` criadas desde 2026-06-01 com "react-router 8", "react router v8" ou "react-router ssr false" não trouxe nenhuma issue sobre compatibilidade com o React Router 8. — [GitHub search: nrwl/nx](https://github.com/nrwl/nx/issues?q=react-router+8)
- O post do Nx 24 trata de *affected* por tarefa, diretivas em arquivos de teste e `waitFor: "ready"`; a busca não encontrou nele nenhuma menção a React Router ou Vitest 5. — [Nx 24 release](https://nx.dev/blog/nx-24-release)
- React Router v8 (2026-06-17):
  - Exige Node 22.22.0+, React 19.2.7+ e Vite 7+.
  - É publicado só como ESM.
  - Remove `react-router-dom` ("Use `react-router` and `react-router/dom` instead").
  - `splitRouteModules` vira opção padrão.
  - O post não descreve mudança no SPA mode nem no `ssr:false`.
  - — [Remix blog: React Router v8](https://remix.run/blog/react-router-v8)
- Doc do SPA mode, versão 8.5.4:
  - "Set the `ssr` flag to `false` in `react-router.config.ts`."
  - "setting `ssr:false` only disables _runtime server rendering_. React Router will still server render your root route at _build time_ to generate the `index.html` file. This is why your project still needs a dependency on `@react-router/node` and your routes need to be SSR-safe."
  - Em SPA mode, só a rota raiz pode ter `loader`, a menos que a rota seja pré-renderizada.
  - — [React Router: SPA mode](https://reactrouter.com/how-to/spa)

### Inferences
- **[estimativa]** O item "Confirmar o suporte do plugin do Nx ao React Router 8" do ADR-0012 tem duas respostas. Para o **plugin inferido**, a resposta é sim: ele só chama a CLI `react-router` e lê o `react-router.config`, e o código do Nx já trata `@react-router/dev` com *major* maior que 7 como compatível com o Vite 8. Para o **gerador**, a resposta é não: ele cria um app React Router 7 com SSR. O plano do marco 2 precisa de um passo explícito: gerar e então trocar para 8.5.x, pôr `ssr: false` e remover `@react-router/serve` e `isbot`, ou escrever o projeto à mão.
- **[estimativa]** Como a rota raiz é renderizada no build mesmo com `ssr: false`, o `<Canvas>` do R3F e o Worker não podem ser avaliados no nível de módulo da rota raiz. Basta mantê-los em rotas filhas ou atrás de `HydrateFallback`/carregamento no cliente. A sessão não testou isso.
- **[estimativa]** Atualizar o Nx de 24.0.3 para 24.1.1 (elegível) traz correções diretas para este cenário: tipos do React Router gerados em dobro e erros de tipo no projeto e2e de Playwright gerado. A mudança de 24.1.0 que faz os alvos do Vitest e do ESLint rodarem a partir da raiz do workspace merece um teste no `sim-engine` antes.
- **[estimativa]** O gerador instala `@testing-library/react` 16.3.0 e `@types/node ^22`. O repositório fixa `@types/node` 24.19.2. Convém revisar as versões que o gerador escreve no `package.json`, por causa do `saveExact` e da política de atualização manual.

## 4. Base UI e shadcn/ui

### Takeaway
O shadcn/ui com Base UI é oficial: é a base padrão desde julho de 2026, e o próprio shadcn chama o Base UI de estável. O pacote se chama `@base-ui/react`; o nome antigo `@base-ui-components/react` está **deprecado** ("Package was renamed to @base-ui/react") e parou no 1.0.0-rc.0. O Base UI está na 1.9.0 (09/10/2026), sem release nova há 68 dias, mas o repositório recebe commits diários. A CLI `shadcn` tem um modelo para React Router (`init -t react-router`) e suporte a monorepo.

### Cited Findings
- `@base-ui/react`: `latest` 1.9.0 (2026-10-09). Cadência de *minor* em 2026: 1.3.0 (03-12), 1.4.0 (04-13), 1.5.0 (05-19), 1.6.0 (06-18), 1.7.0 (08-04), 1.8.0 (09-04), 1.9.0 (10-09). *Peers*: `react ^17 || ^18 || ^19`, mais `date-fns` e `@date-fns/tz` opcionais. — [npm registry: @base-ui/react](https://registry.npmjs.org/@base-ui%2Freact)
- `@base-ui-components/react`: `latest` 1.0.0-rc.0 (2025-12-04), com `deprecated: "Package was renamed to @base-ui/react"`. — [npm registry: @base-ui-components/react](https://registry.npmjs.org/@base-ui-components%2Freact)
- O repositório `mui/base-ui` tinha último *push* em 2026-12-16, 11.660 estrelas e 522 issues abertas, com commits em 15 e 16/12 (drawer, popups, number field). A última release no GitHub é a v1.9.0. — [GitHub API: mui/base-ui](https://api.github.com/repos/mui/base-ui); [releases](https://github.com/mui/base-ui/releases)
- Anúncio "Base UI as the Default":
  - "New projects now use Base UI by default."
  - "Base UI is stable", na versão 1.6.0 e com mais de 6 M de downloads por semana.
  - "Radix is not being deprecated." Para manter Radix: `pnpm dlx shadcn init -b radix`.
  - — [shadcn/ui changelog: Base UI as the Default](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)
- Entradas do changelog depois de julho: Questionnaire (ago), "cn" (set), que troca `clsx` + `tailwind-merge` por um pacote `cn` próprio, e Trace e Code Block (out), "available for Base UI, React Aria and Radix across all eight styles". Não há entrada de novembro nem de dezembro. — [shadcn/ui changelog](https://ui.shadcn.com/docs/changelog)
- Instalação com React Router:
  - `pnpm dlx shadcn@latest init -t react-router` cria o projeto.
  - Com `--monorepo`, os componentes vão para um pacote `@workspace/ui`.
  - A página não diz se o modelo usa o modo *framework* nem qual base usa.
  - — [shadcn/ui: React Router](https://ui.shadcn.com/docs/installation/react-router)
- CLI `shadcn` 4.24.1 (2026-12-04), Node `>=20.18.1`. — [npm registry: shadcn](https://registry.npmjs.org/shadcn)

### Inferences
- **[estimativa]** Nada aqui muda a decisão 8 do ADR-0012. O nome correto do pacote para o plano é `@base-ui/react`.
- **[estimativa]** O pacote `cn` (set/2026) é uma dependência a mais que o `shadcn init` instala. Pela política de dependências pequenas do ADR-0010, ele merece a mesma checagem de manutenção que os outros pacotes.
- **[palpite]** A pausa de 2 meses sem release do Base UI, com commits diários, sugere uma 1.10 ou uma versão maior a caminho. Não há anúncio.

## 5. use-intl

### Takeaway
O use-intl está na 4.16.2 (10/12, ainda não elegível; a 4.16.1 de 08/12 é). Funciona sem Next.js, com `IntlProvider` e `useTranslations`. Mensagens ICU com `plural`, `select`, `selectordinal` e casos exatos `=0` são documentadas. Uma mudança de dezembro troca a dependência `icu-minify` por `@eloqnt/icu-minify`: mesmo repositório e mesmo mantenedor, publicada por GitHub Actions.

### Cited Findings
- `use-intl`: `latest` 4.16.2 (2026-12-10). Releases recentes: 4.15.0 (11-11), 4.16.0 (12-08), 4.16.1 (12-08), 4.16.2 (12-10). *Peer*: `react ^17 || ^18 || ^19`. Dependências da 4.16.2: `@eloqnt/icu-minify ^4.16.1`, `intl-messageformat ^11.1.0 || ^12.0.0`, `@formatjs/fast-memoize`, `@schummar/icu-type-parser`. Até a 4.16.0, a dependência era `icu-minify`. Mantenedor: `amann`. — [npm registry: use-intl](https://registry.npmjs.org/use-intl)
- `@eloqnt/icu-minify`:
  - Criado em 2026-12-08; `latest` 4.16.1.
  - Repositório `github.com/amannn/next-intl`, mantenedor `amann`, publicado por GitHub Actions.
  - Descrição: "ICU message format compiler with a <1KB runtime bundle footprint".
  - — [npm registry: @eloqnt/icu-minify](https://registry.npmjs.org/@eloqnt%2Ficu-minify)
- next-intl 4.17.1 (2026-12-08): "Depend on `@eloqnt/icu-minify` (formerly `icu-minify`) for precompiled messages". Na 4.17.0, o pacote passou a ser construído com `vp pack` (Rolldown e Oxc), e "The published code is equivalent". — [next-intl releases](https://github.com/amannn/next-intl/releases)
- O core é "agnostic and can be used independently—either in React apps or any other JavaScript environment". Server Components e roteamento do Next ficam fora dele. "`NextIntlProvider` is called `IntlProvider` in `use-intl`." — [next-intl: core library](https://next-intl.dev/docs/environments/core-library)
- Plural ICU: exemplo `"You have {count, plural, =0 {no followers yet} =1 {one follower} other {# followers}}."`; "you can always use the `=value` syntax to match a specific number (e.g. `=0`)". `selectordinal` e `select` também são suportados, e "Messages are always parsed". — [next-intl: translations](https://next-intl.dev/docs/usage/translations)

### Inferences
- **[estimativa]** A decisão 9 do ADR-0012 (use-intl, ICU, caso `=0`) continua válida sem mudança.
- **[estimativa]** A troca para o escopo `@eloqnt` é uma renomeação legítima: mesmo repositório, mesmo mantenedor e publicação por CI. Mesmo assim, é um pacote novo na árvore, com 8 dias, e passa pelo `minimumReleaseAge` e pelo `trustPolicy: no-downgrade` do pnpm. Fixar a 4.16.1 hoje evita depender da 4.16.2, que ainda não é elegível.

## 6. Alertas de segurança e incidente de cadeia de suprimentos

### Takeaway
Nenhuma das versões recomendadas tem alerta aberto: o endpoint de alertas do npm respondeu vazio para todas. Dois achados merecem nota. (1) Em 01/12/2026, o **React Router recebeu 6 alertas** que afetam a linha 8 abaixo de 8.3.1, 8.4.0 ou 8.5.1. A maioria exige SSR ou RSC, mas um ReDoS em `matchPath`/`matchRoutes` afeta também o navegador. Por isso, o piso deve ser 8.5.1, e o ADR-0012 só diz "React Router 8". (2) O **`echarts-for-react` foi comprometido em 19/05/2026** (campanha *Mini Shai-Hulud*): as versões maliciosas 3.0.7, 3.1.7 e 3.2.7 já foram removidas do registro. A 3.1.0 (17/11/2026) foi publicada por *trusted publishing* com proveniência.

### Cited Findings
- Endpoint de alertas do npm: consultado com as versões react 19.3.1; vite 8.3.5, 8.4.2 e 8.4.4; react-router e `@react-router/*` 8.5.3 e 8.5.4; R3F 9.8.2; drei 10.7.9; three 0.186.1 e 0.187.0; test-renderer 9.1.1; zustand 5.1.0; react-query 5.108.7; idb 8.0.4; `@base-ui/react` 1.9.0; shadcn 4.24.1; tailwindcss e `@tailwindcss/vite` 4.3.5; use-intl 4.16.1 e 4.16.2; echarts 6.1.0; echarts-for-react 3.1.0; recharts 3.11.3; `@testing-library/react` 16.3.3; `@testing-library/dom` 10.4.2; `nx` e `@nx/*` 24.0.3 e 24.1.1; `@vitejs/plugin-react` 6.3.1; vitest 5.0.5 e 5.1.2; playwright 1.65.0, 1.65.2 e 1.66.0. A resposta foi `{}`, sem nenhum alerta. — [npm bulk advisories](https://registry.npmjs.org/-/npm/v1/security/advisories/bulk)
- **React Router: alertas de 2026-12-01.**

  | GHSA | Severidade | Afeta (linha 8) | Corrigido | Modos afetados |
  |---|---|---|---|---|
  | GHSA-x8j4-g9rr-8j87 (ReDoS em `matchPath`/`matchRoutes`) | alta | `>=8.0.0 <8.3.1` | 8.3.1 | Declarative, Data, Framework, RSC. "Impact may occur in the browser or on the server" |
  | GHSA-8wpx-2pj4-ggvx (CSRF na validação de Origin) | média | `<8.3.1` | 8.3.1 | Framework, RSC (servidor) |
  | GHSA-7m2v-44vx-v55w (redirecionamento aberto com tab) | média | `<8.3.1` | 8.3.1 | Data, Framework, RSC; exige destino controlado pelo atacante |
  | GHSA-2rq8-3rm6-2w8f (DoS na descoberta de rotas) | alta | `<8.5.1` | 8.5.1 | Framework "requires server-side rendering with lazy route discovery" |
  | GHSA-qhgm-jj2j-75wj (prototype pollution no turbo-stream) | alta | `<8.5.1` | 8.5.1 | Framework; exige dados serializados sob influência do atacante |
  | GHSA-mjj8-rxh9-q8f5 (XSS em redirect no RSC) | média | `<8.4.0` | 8.4.0 | só RSC (instável) |

  — [GHSA-x8j4-g9rr-8j87](https://github.com/advisories/GHSA-x8j4-g9rr-8j87); [GHSA-8wpx-2pj4-ggvx](https://github.com/advisories/GHSA-8wpx-2pj4-ggvx); [GHSA-7m2v-44vx-v55w](https://github.com/advisories/GHSA-7m2v-44vx-v55w); [GHSA-2rq8-3rm6-2w8f](https://github.com/advisories/GHSA-2rq8-3rm6-2w8f); [GHSA-qhgm-jj2j-75wj](https://github.com/advisories/GHSA-qhgm-jj2j-75wj); [GHSA-mjj8-rxh9-q8f5](https://github.com/advisories/GHSA-mjj8-rxh9-q8f5)
- A versão 8.5.0 (`latest` na pesquisa de outubro) está na faixa vulnerável de GHSA-2rq8 e GHSA-qhgm. — mesmas fontes; [npm registry: react-router](https://registry.npmjs.org/react-router)
- **Vite**: os alertas de 2026 na linha 8 afetam até 8.3.2 (corrigidos na 8.3.3), mais um só do beta 8.4.0-beta.1. O 8.3.5 fixado no repositório e o 8.4.x estão fora das faixas. Vários alertas tratam só do servidor de desenvolvimento (`server.fs`, `launch-editor`). — [GitHub Advisory DB: vite](https://github.com/advisories?query=ecosystem%3Anpm+vite)
- **ECharts**: GHSA-fgmj-fm8m-jvvx (XSS, média, 2026-05-26) afeta `echarts < 6.1.0`, corrigido na 6.1.0. — [GHSA-fgmj-fm8m-jvvx](https://github.com/advisories/GHSA-fgmj-fm8m-jvvx)
- **Nx**: os alertas de 2026 (injeção de comando, *sockets* do daemon, *path traversal* no `migrate`, *zip-slip* no cache remoto, CORS do `nx graph`) afetam até as linhas 22.x e 23.x (corrigidos até 23.2.1). Nenhum afeta a 24.x. — [GitHub Advisory DB: nx](https://github.com/advisories?query=ecosystem%3Anpm+nx)
- **happy-dom** (ambiente DOM possível para o Vitest): GHSA-834v-8h66-3h79 (alta, 2026-10-23) afeta `>=17.0.0 <=21.0.3`; o `latest` 21.0.4 (2026-10-20) está corrigido. **jsdom**: nenhum alerta de 2026. — [GitHub Advisory DB: happy-dom](https://github.com/advisories?query=ecosystem%3Anpm+happy-dom)
- **echarts-for-react**:
  - O campo `time` do registro lista as versões 3.0.7, 3.1.7 e 3.2.7, publicadas em 2026-05-19 entre 01:47 e 02:06 UTC. Elas não existem mais em `versions`, e não há `_npmUser` nem assinatura registrada para elas.
  - A 3.1.0 (2026-11-17) foi publicada por "GitHub Actions" com `trustedPublisher` (OIDC) e atestado de proveniência SLSA v1.
  - O número 3.1.0 é menor que o das versões removidas.
  - — [npm registry: echarts-for-react](https://registry.npmjs.org/echarts-for-react)
- O registro OSV MAL-2026-4132 lista 3.0.7, 3.1.7 e 3.2.7 como maliciosas: "modified to include a malicious preinstall hook executing the obfuscated Bun payload". A Snyk descreve "Embedded Malicious Code" nas versões 3.1.7 e 3.2.7. — [OSV MAL-2026-4132](https://osv.dev/vulnerability/MAL-2026-4132); [Snyk SNYK-JS-ECHARTSFORREACT-16755035](https://security.snyk.io/vuln/SNYK-JS-ECHARTSFORREACT-16755035)
- Segundo as fontes de segurança, o vetor foi a conta npm `atool`, comprometida dentro da campanha *Mini Shai-Hulud* contra pacotes AntV. Os números variam por fonte: 314 pacotes em cerca de 22 minutos (The Register) e 631 versões maliciosas em 314 pacotes (OSV, segundo o resumo da busca). — [Microsoft Security Blog (2026-05-20)](https://microsoft.com/en-us/security/blog/2026/05/20/mini-shai-hulud-compromised-antv-npm-packages-enable-ci-cd-credential-theft); [StepSecurity](https://www.stepsecurity.io/blog/compromised-atool-npm-account-delivers-ci-cd-credential-stealer-across-24-packages-echarts-for-react-package-timeago-js); [The Register (2026-05-19)](https://www.theregister.com/cyber-crime/2026/05/19/shai-hulud-keeps-burrowing-314-npm-packages-infected-after-another-account-compromise/5242601)
- Notas da 3.1.0: limpeza de *listeners*, tipo de retorno para React 19, `tslib` declarado como dependência, novo **mapa de `exports`** ("so bundlers resolve lib/* to the ESM build") e "Add OIDC npm publishing workflow". Repositório: 5.010 estrelas, 45 issues abertas. — [echarts-for-react v3.1.0](https://github.com/hustcc/echarts-for-react/releases/tag/v3.1.0); [GitHub API: hustcc/echarts-for-react](https://api.github.com/repos/hustcc/echarts-for-react)
- A busca não encontrou um *binding* oficial do Apache ECharts para React. O `echarts-for-react` é mantido pela comunidade, e há alternativas menores (`react-use-echarts`, `echarts-next-for-react`) sem verificação de manutenção nesta sessão. — [busca: "Apache ECharts official React wrapper"](https://unpkg.com/echarts-for-react@3.1.0/README.md); [react-use-echarts README](https://raw.githubusercontent.com/chensid/react-use-echarts/HEAD/README.md)

### Inferences
- **[estimativa]** Para o Takt com `ssr: false`, quase todos os alertas do React Router não se aplicam: exigem servidor, RSC ou serialização no servidor. A exceção é o ReDoS GHSA-x8j4, que roda no navegador; o pior caso é travar a aba de quem abre uma URL criada pelo atacante. A regra prática é fixar React Router `>=8.5.1` e não "React Router 8" genérico.
- **[estimativa]** As políticas que o repositório já usa (`minimumReleaseAge` de 7 dias, `strictDepBuilds` com `allowBuilds`, `trustPolicy: no-downgrade`) teriam barrado o incidente do `echarts-for-react`: as versões maliciosas foram removidas em menos de 7 dias e dependiam de um *preinstall*. A defesa existe, mas o histórico pesa na escolha.
- **[estimativa]** Para o marco 2, que tem um único gráfico (aquecimento), usar o `echarts` direto, com um componente próprio pequeno (`init` num `ref`, `setOption`, `resize` com `ResizeObserver`, `dispose` na desmontagem), segue o ADR-0010: código próprio testado em vez de um *wrapper* de terceiros. Ele também elimina uma conta de mantenedor que já foi comprometida. Se o *wrapper* for usado, a versão é a 3.1.0 exata. O novo mapa de `exports` impede *deep imports* de `echarts-for-react/lib/*` fora do mapa.
- **[estimativa]** ECharts: fixar `>=6.1.0`, por causa do XSS corrigido nessa versão.

## 7. Manutenção desde outubro de 2026 e alternativas

### Takeaway
Nenhum pacote da lista ficou sem manutenção desde outubro. Todos tiveram release ou commits nos últimos dois meses, exceto a drei 10.x, cujo último estável é de 25/09 e cujo desenvolvimento seguiu para o ramo da v11. As notas antigas já registravam esse padrão: a drei passou 9 meses sem release estável entre nov/2025 e ago/2026. Não achei alternativa claramente mais adotada que mude alguma escolha. O ECharts não tem release desde maio, mas o repositório segue ativo.

### Cited Findings
- Último estável por pacote:
  - `@react-three/drei` 10.7.9 (2026-09-25); o repositório tinha último *push* em 2026-12-08 e 79 issues abertas; a v11 segue em alpha (alpha.8, 2026-12-03).
  - `echarts` 6.1.0 (2026-05-19); o repositório `apache/echarts` tinha último *push* em 2026-12-15.
  - `idb` 8.0.4 (2026-10-06).
  - `@testing-library/react` 16.3.3 (2026-08-27).
  - `@react-three/test-renderer` 9.1.1 (2026-07-31), com 10.0.0-beta.1 (2026-12-05) junto com o R3F.
  - Os demais publicaram em novembro ou dezembro.
  - — [npm registry](https://registry.npmjs.org/); [GitHub API: pmndrs/drei](https://api.github.com/repos/pmndrs/drei); [GitHub API: apache/echarts](https://api.github.com/repos/apache/echarts)
- Zustand 5.1.0 (2026-11-06): o `persist` aceita leituras `PromiseLike`, e `persist.rehydrate()` passa a devolver `Promise<void>`; o `devtools` ganha `actionCreators`. — [zustand v5.1.0](https://github.com/pmndrs/zustand/releases/tag/v5.1.0)
- `@vitejs/plugin-react` 6.x aceita só `vite ^8.0.0`; a 4.7.0 e a 5.0.0 aceitavam até o Vite 7. A `@vitejs/plugin-react-swc` 4.3.3 (2026-07-30) aceita `vite ^4 … ^8`. — [npm registry: @vitejs/plugin-react](https://registry.npmjs.org/@vitejs%2Fplugin-react); [@vitejs/plugin-react-swc](https://registry.npmjs.org/@vitejs%2Fplugin-react-swc)
- TypeScript: `latest` 7.0.2 (2026-07-08), com 7.1.1-rc (2026-12-04). O `@nx/*` 24.1.1 declara `typescript ^5.8.0 || ^6.0.0`, e o `@react-router/dev` 8.5.3 aceita `^5.1 || ^6 || ^7`. — [npm registry: typescript](https://registry.npmjs.org/typescript); [@nx/react](https://registry.npmjs.org/@nx%2Freact); [@react-router/dev](https://registry.npmjs.org/@react-router%2Fdev)

### Inferences
- **[estimativa]** Os riscos de manutenção são os mesmos de outubro. A drei 10 recebe pouca correção enquanto a v11 não sai. O ECharts tem cadência lenta, com uma *minor* em cerca de 10 meses. Nenhum dos dois pede troca agora.
- **[estimativa]** O TypeScript fixado em 6.0.3 continua sendo o correto para o marco 2: o Nx 24 ainda não declara suporte ao TypeScript 7.
- **[estimativa]** No marco 2, o `reactRouter()` substitui o `@vitejs/plugin-react` no build e no `dev`. O modelo do Nx desliga o `reactRouter()` dentro do Vitest e não acrescenta o `react()`. É preciso confirmar no protótipo como o JSX é transformado nos testes do app.
- **[palpite]** O Recharts 3 (decisão 10) não entra no marco 2, que só tem o gráfico de aquecimento. Adiar a dependência até o primeiro gráfico de indicadores reduz a árvore sem mudar o ADR.

## 8. O que isso muda no ADR-0012

### Takeaway
Nada **força** um novo ADR. As escolhas continuam compatíveis entre si em 16/12/2026, e a trava do R3F (`<19.4`) não pesa porque o React 19.4 não existe. Há quatro ajustes de detalhe que cabem no plano do marco 2. Só o primeiro mexe no texto do ADR, que está aceito e por isso só muda por um registro que o substitua.

### Inferences
- **[estimativa]** **Em aberto "Confirmar o suporte do plugin do Nx ao React Router 8"**: fica respondido. O plugin inferido funciona, mas o gerador cria React Router 7 com SSR. O plano precisa do passo de ajuste da seção 3. Isso é detalhe de implementação, não decisão nova.
- **[estimativa]** **Piso de segurança do React Router**: `>=8.5.1` (alertas de 01/12/2026). O ADR já pede versões fixadas, então basta fixar 8.5.3 ou 8.5.4 no plano.
- **[estimativa]** **Binding do ECharts**: o ADR não nomeia o `echarts-for-react`. Escolher um componente próprio, em vez do *wrapper* comprometido em maio, cabe no plano e segue o ADR-0010.
- **[estimativa]** **three**: o ADR não fixa a revisão do three. Escolher entre 0.186.1 e 0.187.0 com a drei 10.7.9 cabe no plano.
- **[palpite]** Um novo ADR só seria necessário se o projeto decidisse adotar já o R3F 10 (beta, WebGPU por padrão, sem drei 10) ou trocar o React Router em modo *framework* pelo modo biblioteca para fugir do gerador do Nx. Nenhuma das duas coisas parece justificada hoje.

## Gaps
- Não testei, nem em projeto descartável, a combinação Nx 24 + React Router 8.5 + `ssr: false` + Vite 8.4 + Vitest 5. A compatibilidade aqui vem de *peers*, código e documentação.
- Não achei data oficial para o R3F 10 estável nem para a drei 11.
- Não confirmei na documentação do pnpm, nesta sessão, que o `minimumReleaseAge` vale para dependências transitivas.
- Não verifiquei a manutenção das alternativas ao `echarts-for-react` (`react-use-echarts` e outras).
- Os números de pacotes afetados pelo *Mini Shai-Hulud* vêm de resumos de busca de fontes secundárias e divergem entre si; só a lista de versões do `echarts-for-react` foi conferida direto no registro.
- Não li as notas do Vite 8.4.0 (2026-11-26) atrás de mudanças que afetem o React Router ou o Tailwind.
