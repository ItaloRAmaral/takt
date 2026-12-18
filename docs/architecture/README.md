# Arquitetura

> **Resumo.** Documentos vivos que descrevem **como** o Takt é construído e funciona hoje. O **porquê** de cada escolha está nos ADRs, em [`../adr/`](../adr/README.md). Quando o código muda, estes documentos mudam junto; os ADRs, não.

Atualizado em 18/12/2026.

## Convenções

- **Vivo:** atualizado no mesmo pull request que muda o comportamento descrito.
- **Um documento por app ou lib**, com até cerca de 300 linhas; se crescer, divide.
- **Aponta para os ADRs** em vez de repetir o porquê.
- **Pendências marcadas** como "em aberto", nunca decididas em silêncio.

## Visão geral

```
 Navegador
 ┌──────────────────────────────────────────────────────────────┐
 │ takt-web-app (Vite + React, estático)                        │
 │   editor e cena 3D ── @takt/sim-engine (Web Worker)          │
 │   IndexedDB (rascunhos locais)    @takt/plant-schema         │
 └───────────────┬──────────────────────────────────────────────┘
                 │ HTTPS, cookie de sessão (mesmo site)
 ┌───────────────▼──────────────────────────────────────────────┐
 │ proxy reverso: arquivos estáticos + /api → API               │
 └───────────────┬──────────────────────────────────────────────┘
 ┌───────────────▼──────────────────────────────────────────────┐
 │ takt-core-api (NestJS): identidade, organizações, papéis,    │
 │ planos, grupos, registro de plantas, auditoria               │
 │   @takt/plant-schema (validação de importações)              │
 └───────┬───────────────────────────────────┬──────────────────┘
         │ Prisma + RLS                      │ stdout (JSON) + OpenTelemetry
 ┌───────▼────────┐                  ┌───────▼───────────────────┐
 │ PostgreSQL     │                  │ logs e traces             │
 └────────────────┘                  └───────────────────────────┘
```

**A simulação roda no navegador.** A API guarda e protege plantas, mas não simula. Simulações no servidor (`takt-sim-worker`) ficam para Analisar.

## Documentos

| Documento | Conteúdo | Status |
| --- | --- | --- |
| [code-style.md](code-style.md) | Guia de estilo: princípios de design, critérios de desvio, TypeScript, convenções por projeto, checklist de revisão | Criado |
| [takt-core-api.md](takt-core-api.md) | API: estrutura, fluxo de uma requisição, erros, validação, banco, observabilidade, segurança | Criado |
| [workspace.md](workspace.md) | Monorepo: projetos, versões fixadas e exceções, segurança da instalação, lint, testes, cobertura, mutação, hooks e CI | Criado |
| [takt-web-app.md](takt-web-app.md) | App web: estrutura, da abertura ao resultado, estado, idioma, Worker, resultado, cena, testes, Nx e build | Em construção |
| [sim-engine.md](sim-engine.md) | Motor de simulação: estrutura, erros, gerador e distribuições (cresce a cada sub-plano do roteiro) | Em construção |
| [plant-schema.md](plant-schema.md) | Esquema da planta: documento, limites, validação, cenários, padrões e JSON Schema | Em construção |
