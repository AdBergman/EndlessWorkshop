# Frontend React Style Guide

> **For the old code only.** New code follows [Architecture of the rebuild](../backend/rebuild-architecture.md); the code described here is deleted when the last old page is
> replaced.

Guidance for humans and AI agents working on the EWShop React/Vite frontend.
This is guidance, not automated lint enforcement.

## Core Rules

- Prefer small, behavior-preserving changes over broad rewrites.
- Preserve route behavior, query params, deep links, and API contracts.
- Prefer existing stores, selectors, helpers, components, and tests before adding new abstractions.
- Use product/domain names over generic names like `Panel`, `Renderer`, `Item`, or `data`.
- Keep debug and diagnostic UI opt-in or visually secondary.

## Ownership

- Pages orchestrate routes, query params, store selection, local interaction state, and feature composition.
- Feature helpers under `frontend/src/features/<feature>/` own pure product derivation and view-model building.
- Presentational components render derived props and raise product actions.
- Hooks own reusable stateful React/browser lifecycle behavior.
- Zustand stores own canonical cross-page state, fetched datasets, normalized lookup maps, and route-addressable selected entities.
- CSS stays feature-scoped with stable prefixes and explicit state classes such as `is-selected` or `is-active`.

## Route Hydration

- Data-backed routes must load the datasets they render on mount.
- Do not rely on `GameDataProvider`, route chunk warming, or previous navigation as the only source of data.
- Stores should dedupe loaded and in-flight API calls.
- `GameDataProvider` may warm shared datasets and handle saved-build/share orchestration.
- Direct links should win over default UI state when the URL clearly identifies an entity, such as a quest selecting its major faction.
- Add a first-mount/direct-link test for routes that render backend data.

## State

- Keep `GameDataProvider` orchestration-only.
- Keep interactive/domain state store-native unless it is truly page-local.
- Good page-local state: active tab, transient hover/focus, expanded panels, scroll-active segment, reader choices, debug toggles.
- Do not duplicate lookup state in pages when a canonical store already owns it.
- Do not fetch related stores just because DTO keys exist; fetch only what the UI intentionally renders.
- Derive render data from existing props/store/page state during render when practical.
- Use Effects for synchronization with external systems such as network, browser APIs, timers, observers, and route updates; avoid Effects whose only job is to mirror derived data into another state variable.
- Use `useMemo`, `useCallback`, and `React.memo` deliberately for expensive derivation, stable Effect dependencies, or measured render churn. Do not add memoization by reflex, and do not remove existing memoization during unrelated work without profiling or focused tests.

## Tests

- Test visible user behavior and route/store state that defines the product contract.
- Prefer route hydration, direct-link, back/forward, and API failure tests around high-risk flows.
- Avoid brittle assertions on DOM depth, private helpers, or repeated text uniqueness.
- Keep large fixtures and repeated render setup in named `testUtils` modules.
- Split large page/component specs by user-facing behavior area when they become hard to review.

## Refactoring

- Refactor only when it reduces risk, removes real duplication, or clarifies ownership.
- Extract pure helpers for repeated product derivation.
- Extract components when the child has a clear product concept.
- Extract hooks for reusable lifecycle behavior.
- Do not split files purely to satisfy line counts.
- Do not introduce generic frameworks until two real product surfaces need the same contract.
- During refactors, keep routes, query params, debug tooling, store ownership, copy, and layout stable unless the task explicitly changes them.

## File Size Review

Line counts are prompts for architectural review, not mechanical refactor
requirements. Large cohesive files may remain large when splitting would add
indirection without reducing risk.

| File type | Target | Review threshold | Hard review/refactor threshold |
| --- | ---: | ---: | ---: |
| React page files | 300-500 LOC | 700 LOC | 1000 LOC unless justified |
| React component files | 200-300 LOC | 400 LOC | 600 LOC unless justified |
| Pure helper/view-model files | 300-500 LOC | 700 LOC | 1000 LOC unless justified |
| CSS files | Feature-scoped and sectioned | 1000 LOC | 1500 LOC unless intentionally centralized |

When a file crosses a review threshold, record:
- why it is large
- whether the size is cohesive or mixed-responsibility
- likely extraction candidates
- whether extraction is behavior-preserving
- tests needed before and after extraction
- recommended status: `safe now`, `needs product decision`, `needs techlead decision`, or `defer`

Prioritize by safety and payoff rather than size alone:
- prefer behavior-preserving extraction of coherent responsibilities
- prefer pure-helper tests before risky movement
- avoid style-only churn
- avoid splitting cohesive product concepts into vague fragments
- avoid product behavior changes during refactor goals
- defer anything that needs unresolved UX, routing, store, or product decisions

## Review Signals

- Review page files that mix routing, domain derivation, rendering, debug formatting, and local state.
- Review helpers or components that are hard to test without rendering the whole page.
- Review test files once fixtures, payloads, and setup obscure the behavior under test.
- Treat file length as a signal, not a rule.

## Known High-Risk Areas

- Quest Explorer: route/deep-link hydration, Strategy/Lore path state, progression derivation, debug panels, and large fixtures.
- Tech: share hydration, selected-faction and selected-tech synchronization, image/background readiness.
- App startup: `GameDataProvider`, route chunk warming, and first navigation timing.
- Tooltips: timing, hover/focus behavior, and cross-route reuse.

For Quest semantic work, use `docs/quest_explorer_canonical_semantics_v1.md` as the authority.
