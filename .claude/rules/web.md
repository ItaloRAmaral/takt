---
paths:
  - "apps/takt-web-app/**"
---

# Web rules (takt-web-app)

Source of truth: `docs/architecture/code-style.md`, section 9 (conventions P1 to P18), and ADR-0012. How the app is built today: `docs/architecture/takt-web-app.md`. On doubt, read the code and docs first; if still unclear, ask. Never infer.

- Nothing per frame goes through React: the scene uses refs and reads the store directly in `useFrame`; no `setState` per frame (P12). `frameloop="demand"` with `invalidate()` (P13).
- The scene never computes results; it only replays the engine's event log (RN-SIM-002). Scene and replay logic are pure functions outside components, tested without React (P14).
- Worker messages are a typed discriminated union, with `type` and top-level fields checked at the boundary in both directions.
- Pure components and Hooks, Rules of Hooks (lint, P1). No Effect for derived state or user events; an Effect only syncs with something outside React and lives in a Hook named after its use case (P2). `use...` only for stateful logic (P5).
- Minimal state, local before global (P3). No `useMemo`, `useCallback` or `memo` without a written reason (P4).
- Folders by feature inside `app/`; no global `components/`, `hooks/` or `utils/`; no barrel files (P6).
- A file that exports a component exports only components; components in PascalCase, files in kebab-case; named exports except the React Router route modules (`root.tsx`, `routes.ts`, `routes/**`) (P7). A React context is PascalCase ending in `Context`, in a `.ts` file with its Hooks.
- Props before context; context only for tree dependencies (P8).
- State: Zustand slices for editor and scene; API data through TanStack Query. Read the store only through a Hook with a selector, `useShallow` for selectors that build objects (P9); actions named as events (`runFinished`), not `setX` (P10); the store comes from a factory and is passed by context; a new store per test, never `vi.mock('zustand')` (P11).
- Component tests (`*.browser.spec.tsx`, Vitest browser mode in Chromium): query by role and accessible name, no `data-testid`; `render` from `vitest-browser-react` and `userEvent` from `vitest/browser` (P15). AAA per layer; in end-to-end tests the earlier steps are the Arrange, and a wait there is `waitFor`, not `expect` (P16).
- Every control has an accessible name and visible focus; a busy button uses `aria-disabled`, not `disabled`, so focus stays; single-key shortcuts only with focus in the area; never color alone (P17).
- Text and numbers through `Intl` and ICU messages, with an `=0` plural case; stable English message keys per feature, typed through the `use-intl` `AppConfig`; no dynamic keys; no `toFixed` for visible numbers (P18).
- No `dangerouslySetInnerHTML` (lint); test helpers in `app/tests/helpers/`, imported only by specs (lint).
