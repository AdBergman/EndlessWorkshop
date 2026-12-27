# Active Documentation Index

> **The site is being rebuilt since 2026-12-27.** Start with `AGENTS.md` and `docs/backend/rebuild-architecture.md`; the look comes from the
> [Codex Lab roadmap](codex-lab-roadmap.md). The documents below describe the site that is being replaced.

Current as of 2026-08-28.

## Purpose

This is the starting point for Codex and developers who need current EWShop
project documentation. It maps active docs to their purpose, when to read them,
and their current status so work does not depend on chat memory.

This index should stay short. It points to source documents; it does not
duplicate their content.

## Start Here

For most work, read these in order:

1. `docs/current-action-priorities.md` - current product focus, active
   decisions, and out-of-scope work.
2. `docs/active/README.md` - this active documentation map.
3. `AGENTS.md` - repo-wide working rules, verification expectations, and
   high-risk systems.
4. The area-specific docs below.

## Documentation Reading Strategy

Do not read every active doc by default. Start with current priorities and this
index, then select the smallest relevant doc set for the task type.

- Read category evolution/execution docs only for the Codex categories being
  touched.
- Read architecture or boundary docs when the task changes architecture, data
  ownership, enrichment, routing, or frontend structure.
- Read exporter/backlog docs only for data-quality, metadata, or exporter
  ownership issues.
- Read archived docs only when an active doc points there or the user asks for
  historical context.

| Task type | Read first | Also read |
| --- | --- | --- |
| Any task | `AGENTS.md`, `docs/current-action-priorities.md`, `docs/active/README.md` | Area-specific docs only |
| Codex category evolution | `docs/active/codex-category-evolution-playbook.md` | Target category evolution doc and execution plan |
| Final snapshot Codex ticket | `docs/active/final-snapshot-codex-ticket-plan.md` | `docs/active/final-snapshot-ticket-execution-playbook.md`, final exporter handoff/context docs |
| Codex rich enrichment | `docs/active/codex-rich-enrichment-decision-template.md` | Architecture decision, boundary doc, relevant category docs |
| DB exporter handoff/follow-up | `docs/active/db-exporter-ewshop-handoff-ledger.md` | `docs/active/db-exporter-request-workflow.md`, active handoff/backlog doc linked by the ledger |
| DB exporter metadata issue | `docs/active/db-exporter-ewshop-handoff-ledger.md` | `docs/active/db-exporter-request-workflow.md`, `docs/active/db-exporter-ability-metadata-handoff.md`, related category evolution doc |
| Quest Explorer work | `docs/quest-explorer/README.md` | `docs/quest_explorer_canonical_semantics_v1.md` |
| Backend implementation | `docs/backend/backend-architecture-and-testing-guidelines.md`, `docs/backend/java-code-style.md` | `AGENTS.md`; broad cleanup planning may also read `docs/backend/backend-documentation-and-agent-rules-review-2026-08-17.md` |
| Backend API contract change | `docs/backend/backend-architecture-and-testing-guidelines.md`, `docs/backend/java-code-style.md` | Relevant `api` controller tests and affected frontend type/client/store/rendering tests |
| Backend import change | `docs/backend/backend-architecture-and-testing-guidelines.md`, `docs/backend/java-code-style.md` | `docs/active/import-history-and-data-freshness-design.md`; DB Exporter work also starts with `docs/active/db-exporter-ewshop-handoff-ledger.md` |
| Codex import performance | `docs/active/codex-import-performance-implementation-plan.md` | `docs/active/codex-hydration-performance-investigation.md`, backend import docs |
| Backend persistence/Flyway change | `docs/backend/backend-architecture-and-testing-guidelines.md`, `docs/dependency-and-ci-maintenance.md` | Relevant infrastructure migration/roundtrip tests |
| Generated SEO backend change | `docs/backend/backend-architecture-and-testing-guidelines.md`, `docs/backend/backend-deploy-smoke-checklist.md`, `docs/backend/seo-architecture.md` | `docs/backend/seo-backend-review.md` when planning cleanup |
| Backend documentation/architecture review | `docs/backend/backend-architecture-and-testing-guidelines.md`, `docs/documentation-guidelines.md` | `docs/backend/backend-documentation-and-agent-rules-review-2026-08-17.md` |
| Frontend implementation | `docs/frontend/frontend-architecture-guidelines.md` | Route/component-specific docs |
| Rewrite and prototype review | [Codex Lab roadmap](codex-lab-roadmap.md) | Live Codex baseline for comparison |
| Visual/Codex UI polish | `docs/active/codex-premium-ui-design-baseline.md` | Current priorities, relevant category docs |
| Docs cleanup | `docs/documentation-guidelines.md` | This active README |

## Current Priorities

- `docs/current-action-priorities.md`
  - Purpose: main status entry point for current product, Codex, exporter, route,
    Quest, and visual-priority decisions.
  - Read when: starting any new task, choosing the next implementation slice, or
    checking whether an idea is in scope.
  - Status: active source of truth.

## Codex

- `docs/active/codex-category-evolution-playbook.md`
  - Purpose: repeatable workflow for evolving Codex categories.
  - Read when: starting or closing out any category-specific Codex work.
  - Status: active process source of truth.

- `docs/active/codex-premium-ui-design-baseline.md`
  - Purpose: accepted Codex premium UI direction and visual guardrails.
  - Read when: doing Codex visual/UI work.
  - Status: active design baseline.

- `docs/active/codex-landing-evolution-review.md`
  - Purpose: release-pragmatic landing direction that preserves validated
    retrieval behavior and records the production-style landing baseline.
  - Read when: planning Codex landing polish before release.
  - Status: active design direction.

- `docs/active/codex-spiritual-parent-review.md`
  - Purpose: Codex product-identity direction that reframes earlier Imperial
    Atlas exploration into Research Atlas.
  - Read when: making Codex visual/product identity decisions.
  - Status: active design direction.

- `docs/active/codex-product-experience-review.md`
  - Purpose: product-level Codex UX review across landing, category overview,
    and entry detail experiences.
  - Read when: prioritizing future Codex UX work or checking which reusable
    Codex experience is weakest.
  - Status: active product experience review.

- `docs/active/codex-faction-strategy-profile-decision.md`
  - Purpose: active decision for the next Faction strategy/profile shape inside
    Codex detail, including deferred alternatives and the first implementation
    slice.
  - Read when: touching Factions or Minor Factions profile/detail/package
    information architecture.
  - Status: active decision.

- `docs/active/codex-audit/README.md`
  - Purpose: comprehensive 2026-08-18 Codex category inventory, quality audit,
    remediation backlog, and exporter request register.
  - Read when: planning Codex remediation, checking category provenance,
    distinguishing FE/BE/pipeline/exporter ownership, or validating whether a
    suspected gap was already audited.
  - Status: active remediation program.

- `docs/active/codex-premium-ui-ticket-plan.md`
  - Purpose: historical/current ticket framing for Codex premium UI slices.
  - Read when: checking how earlier Codex UI tickets were intended or closed.
  - Status: partially historical; use with `current-action-priorities.md`.

- `docs/active/codex-shallow-reference-layout-review.md`
  - Purpose: shallow reference category layout decisions and route behavior.
  - Read when: touching Resources, Councilor Effects, Partner Effects, Traits,
    or similar shallow reference surfaces.
  - Status: active reference decision.

- `docs/active/codex-content-quality-diagnostics.md`
  - Purpose: diagnostic workflow for separating EWShop rendering issues from
    exporter/editorial content issues.
  - Read when: investigating thin/noisy/missing Codex content.
  - Status: active diagnostic guide.

- `docs/active/codex-reference-diagnostics.md`
  - Purpose: deterministic engineering diagnostic for unresolved or malformed
    Codex references, including source entry context and visibility hints.
  - Read when: comparing relationship quality across Codex snapshots, imports,
    or exporter responses.
  - Status: active diagnostic guide.

- `docs/active/codex-rich-enrichment-decision-template.md`
  - Purpose: gate for deciding whether rich/domain exports should enrich Codex.
  - Read when: proposing any new Codex rich-import resolver.
  - Status: active decision template.

- `docs/active/codex-rich-vs-codex-import-architecture-decision.md`
  - Purpose: architecture decision for Codex exports, rich/domain exports, and
    frontend enrichment ownership.
  - Read when: deciding whether data belongs in Codex export, rich export, a
    frontend resolver, or exporter backlog.
  - Status: active architecture decision.

- `docs/active/codex-export-vs-rich-export-boundary.md`
  - Purpose: boundary map between Codex export, rich export, frontend resolver,
    and DB exporter backlog ownership.
  - Read when: a data-quality issue overlaps frontend enrichment and exporter
    responsibility.
  - Status: active boundary document.

- `docs/active/codex-rich-import-enrichment-audit.md`
  - Purpose: audit of possible Codex enrichment from rich/domain imports.
  - Read when: evaluating future enrichment candidates after using the decision
    template.
  - Status: active audit with post-pilot notes.

- `docs/active/final-snapshot-codex-ticket-plan.md`
  - Purpose: Jira-style plan for EWShop public Codex compatibility work after
    the final DB Exporter snapshot.
  - Read when: choosing the next small Codex compatibility slice for newly
    available public metadata.
  - Status: active implementation plan.

- `docs/active/final-snapshot-ticket-execution-playbook.md`
  - Purpose: lightweight workflow for starting, scoping, validating, and
    documenting `FS-CODEX-*` tickets.
  - Read when: implementing or investigating a final snapshot compatibility,
    polish, or rich-import adoption ticket.
  - Status: active process guide.

- `docs/active/final-snapshot-release-readiness-review.md`
  - Purpose: release readiness assessment for the current final snapshot
    adoption cycle.
  - Read when: deciding whether the post-handoff Codex/import work is ready to
    ship, what caveats remain, and what the next major direction should be.
  - Status: active release assessment.

- `docs/active/final-snapshot-technical-refactor-review.md`
  - Purpose: technical refactor review for backend/frontend cleanup after the
    final snapshot adoption cycle.
  - Read when: planning post-release cleanup before the next major Codex or
    rich-import feature track.
  - Status: active refactor planning document.

- `docs/active/final-snapshot-import-hygiene-audit.md`
  - Purpose: import hygiene audit for final snapshot/local imports, including
    diagnostics/internal/noisy data boundaries.
  - Read when: checking what local JSON is imported, persisted, API-exposed,
    frontend-consumed, or player-visible.
  - Status: active release-support audit.

- `docs/active/import-history-and-data-freshness-design.md`
  - Purpose: v1 design for durable import run/file-result history and
    player-facing data freshness display.
  - Read when: implementing or reviewing import history, startup/manual import
    tracking, Admin Import history, or Codex data freshness UI.
  - Status: active implementation design.

- `docs/active/codex-hydration-performance-investigation.md`
  - Purpose: performance investigation for Codex initial hydration, API payload
    shape, frontend indexing, rich-store loading, and route-specific load needs.
  - Read when: improving `/codex` load time, adding Codex summary/scoped
    endpoints, or changing Codex store hydration behavior.
  - Status: active performance investigation.

- `docs/active/codex-import-performance-implementation-plan.md`
  - Purpose: actionable plan to remove Codex import cache-rebuild and
    persistence query amplification while preserving Neon scale-to-zero.
  - Read when: implementing or reviewing Codex import persistence fetching,
    cache invalidation/warming, category reads, or Admin Import refresh changes.
  - Status: implemented locally; production smoke and Neon observation pending.

### Codex Category Evolution Docs

Category evolution docs are durable memory for individual Codex categories.
Read them before touching that category.

- `docs/active/codex-actions-evolution.md`
- `docs/active/codex-diplomacy-evolution.md`
- `docs/active/codex-districts-evolution.md`
- `docs/active/codex-equipment-evolution.md`
- `docs/active/codex-heroes-evolution.md`
- `docs/active/codex-improvements-evolution.md`
- `docs/active/codex-quests-evolution.md`
- `docs/active/codex-status-evolution.md`
- `docs/active/codex-technologies-evolution.md`
- `docs/active/codex-traits-evolution.md`
- `docs/active/codex-units-evolution.md`

Status: active category memory. These are not chat summaries; they record
accepted decisions, rejected approaches, open questions, exporter findings, and
closeout results.

### Archived Codex Execution Records

Completed category execution plans and older worklogs now live in:

- `docs/archive/codex/completed-2026-06-24-category-execution-plans/`
- `docs/archive/codex/completed-2026-06-24-worklogs/`

Status: historical task-state records. Use the active category evolution docs
first; read archived execution records only when reconstructing a completed
category pass.

## DB Exporter / Import Metadata

- `docs/active/db-exporter-ewshop-handoff-ledger.md`
  - Purpose: living cross-project ledger for EWShop <-> DB Exporter requests,
    responses, implementation results, and open follow-ups.
  - Read when: starting any DB Exporter handoff, exporter-response,
    exporter-follow-up, final snapshot, import/adoption, or metadata backlog
    work.
  - Status: active handoff ledger.

- `docs/active/db-exporter-request-workflow.md`
  - Purpose: lightweight checklist and prompt templates for creating and
    responding to DB Exporter requests.
  - Read when: drafting a new EWShop exporter request, reviewing whether a
    request is justified, or asking DB Exporter for a structured response.
  - Status: active process guide.

- `docs/active/db-exporter-open-requests.md`
  - Purpose: canonical active work queue for what EWShop is currently asking
    DB Exporter to do.
  - Read when: asking "what is currently requested from DB Exporter?" or
    preparing a focused exporter work batch.
  - Status: active exporter backlog.

- `docs/active/db-exporter-current-handoff-package.md`
  - Purpose: concise current package summary for what to send to DB Exporter
    now, what not to send, current asks, and handoff message wording.
  - Read when: preparing the next EWShop -> DB Exporter handoff packet.
  - Status: active handoff summary.

- `docs/active/db-exporter-ability-metadata-handoff.md`
  - Purpose: active DB exporter metadata backlog. Despite the filename, it now
    also contains non-blocking category metadata findings beyond Abilities.
  - Read when: recording exporter/data-quality issues discovered during frontend
    category evolution.
  - Status: active exporter backlog/handoff.

- `docs/active/db-exporter-codex-vs-rich-contract-summary.md`
  - Purpose: DB-exporter-facing contract summary for rich/domain exports versus
    Codex projection exports, including the current rich export gap review.
  - Read when: deciding whether a finding belongs in rich source-truth export,
    Codex projection export, EWShop resolver work, or exporter backlog.
  - Status: active contract packet.

- `docs/active/db-exporter-final-ewshop-handoff.md`
  - Purpose: final DB Exporter handoff for EWShop import/backend/frontend
    implementation from snapshot `20260622-055736`.
  - Read when: implementing or auditing final snapshot adoption work.
  - Status: active final-snapshot source input.

- `docs/active/db-exporter-final-ewshop-codex-context.json`
  - Purpose: machine-readable final snapshot context for Codex/final-snapshot
    adoption planning.
  - Read when: implementing `FS-CODEX-*` work that needs exported context.
  - Status: active final-snapshot source input.

Closed DB Exporter response records from the earlier `DB-CODEX-DEF-*` cycle
are archived under
`docs/archive/codex/completed-2026-06-23-db-exporter-response-records/` and
indexed by `docs/active/db-exporter-ewshop-handoff-ledger.md`.

## Quest Explorer

- `docs/quest-explorer/README.md`
  - Purpose: current Quest Explorer documentation entry point.
  - Read when: starting any `/quests` work.
  - Status: active entry point.

- `docs/quest_explorer_canonical_semantics_v1.md`
  - Purpose: semantic authority for Quest Explorer terminology and topology.
  - Read when: touching Quest Explorer data semantics, lore/strategy adapters,
    progression, branches, or route-owned Quest concepts.
  - Status: active semantic authority.

Quest Codex docs under `docs/active/codex-quests-*.md` describe the Codex
category boundary. The rich `/quests` route owns Quest exploration.

## Frontend Architecture

- `docs/frontend/frontend-architecture-guidelines.md`
  - Purpose: React/TypeScript boundaries for pages, helpers, components, hooks,
    Zustand, CSS, tests, and refactors.
  - Read when: changing frontend code or reviewing AI-generated frontend work.
  - Status: active frontend style guide.

- `docs/frontend/frontend-testing-strategy.md`
  - Purpose: testing shape and AI-assisted test heuristics.
  - Read when: adding or restructuring frontend tests.
  - Status: active guidance.

- `docs/frontend/frontend-production-smoke-checklist.md`
  - Purpose: production-build smoke checklist.
  - Read when: validating production builds or release-like route checks.
  - Status: active checklist.

- `docs/frontend/frontend-refactor-backlog.md`
  - Purpose: known frontend refactor backlog and review signals.
  - Read when: planning a bounded refactor.
  - Status: active backlog, not an instruction to refactor immediately.

- `docs/frontend/self-correcting-frontend-implementation-guide.md`
  - Purpose: rigorous implementation workflow for complex frontend tasks.
  - Read when: a frontend task needs an explicit spec/design/test/runtime loop.
  - Status: active guidance.

- `docs/frontend/svg-icon-contracts.md`
  - Purpose: icon handoff and SVG usage contract.
  - Read when: adding or resolving icons.
  - Status: active icon contract.

## SEO / Routing

- `docs/frontend/public-route-contract.md`
  - Purpose: active route ownership matrix for SPA routes, generated SEO routes,
    redirects, admin routes, and hard 404s.
  - Read when: touching routes, deep links, SEO pages, or redirects.
  - Status: active routing contract.

- `docs/backend/seo-architecture.md`
  - Purpose: active SEO backend architecture.
  - Read when: changing generated SEO backend behavior.
  - Status: active backend SEO contract.

- `docs/frontend/routing-diagnosis.md`
  - Purpose: completed routing diagnosis and cleanup record.
  - Read when: historical route incident context is needed.
  - Status: historical context, not active backlog.

## Visual / UX

- [Codex Lab prototypes and roadmap](codex-lab-roadmap.md)
- [Codex Lab page types and the faction entry](codex-lab-faction-entry.md)
  - Read for the rewrite, prototype reviews and the distinction from live UI work.

- `docs/active/codex-premium-ui-design-baseline.md`
  - Purpose: Codex visual/product direction.
  - Read when: doing Codex UI polish or category surface work.
  - Status: active design baseline.

- `docs/active/codex-premium-ui-ticket-plan.md`
  - Purpose: Codex UI ticket history and remaining framing.
  - Read when: reconstructing accepted/rejected Codex UI slices.
  - Status: partially historical; confirm current scope in priorities first.

## General Maintenance Docs

- `docs/documentation-guidelines.md`
  - Purpose: rules for active vs archived docs.
  - Read when: creating, archiving, or cleaning docs.
  - Status: active documentation policy.

- `docs/dependency-and-ci-maintenance.md`
  - Purpose: dependency, CI, and workflow maintenance rules.
  - Read when: changing dependencies, CI, or workflow tooling.
  - Status: active maintenance policy.

- `docs/backend/java-code-style.md`
  - Purpose: Java/backend coding style.
  - Read when: changing backend Java code.
  - Status: active backend style guide.

- `docs/backend/backend-architecture-and-testing-guidelines.md`
  - Purpose: canonical backend architecture, package, contract, testing, file
    size, runtime, and AI-agent implementation guidance.
  - Read when: changing backend Java, API contracts, imports, persistence,
    Flyway migrations, generated SEO, backend runtime config, or backend tests.
  - Status: active backend source of truth.

- `docs/backend/backend-deploy-smoke-checklist.md`
  - Purpose: canonical backend deploy/runtime smoke checklist aligned with the
    deploy workflow.
  - Read when: changing backend runtime, Docker/deploy configuration,
    production route behavior, generated SEO persistence, compression, or
    public API availability.
  - Status: active backend smoke guidance.

- `docs/backend/backend-documentation-and-agent-rules-review-2026-08-17.md`
  - Purpose: backend documentation, AI-agent rule, application-state, and
    technical debt review with action plan.
  - Read when: improving backend rules/docs, planning backend cleanup, or
    checking current backend documentation gaps before a broad backend pass.
  - Status: active backend improvement review.

## Archives

`docs/archive/` is historical context only. Do not start there unless an active
doc points to a specific archived record or the user explicitly asks for history.

Archived docs may contain superseded handoffs, old audits, design templates,
completed investigations, and implementation bundles. They are evidence, not
current instructions.

Recently archived Codex records:

- `docs/archive/codex/completed-2026-06-24-category-execution-plans/`
- `docs/archive/codex/completed-2026-06-24-worklogs/`
- `docs/archive/codex/diagnostics-evidence-2026-06-24/`

## Maintenance Rules

- When creating a new active doc, add it to this index.
- When archiving, replacing, or superseding a doc, update this index.
- Update active docs only when durable project knowledge changes; routine
  implementation work does not need doc churn unless an active doc becomes
  inaccurate.
- Keep `docs/current-action-priorities.md` as the main status entry point.
- Keep category evolution docs as durable memory, not chat summaries.
- Do not duplicate large content here; link to source docs with short purpose
  and status notes.
- If a doc seems stale but you are unsure, leave it active and report it as
  ambiguous rather than archiving it silently.
