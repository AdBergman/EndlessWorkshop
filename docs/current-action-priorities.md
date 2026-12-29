# Current Action Priorities

Current as of 2026-06-23, and only for the old site, which is still live from the branch `live`.

**Since 2026-12-27 `main` is being rebuilt** with a new look and new pages, so "avoid broad visual rewrites" below does not hold there. How the
rebuild is made: `docs/backend/rebuild-architecture.md`.

This list reflects the current product focus:

- Do not work on unit art right now.
- Avoid broad site-wide visual rewrites. Visual work should happen only in
  areas already being touched, and in small independently reviewable passes.
- For the active documentation map and task-specific reading strategy, use
  `docs/active/README.md`.

## P0 - DB Exporter Definitive Response Import And QA

Owner: DB exporter team primarily; EWShop backend/frontend as consumers.

Status: complete for the current definitive response/import QA pass.

Start here:

- `docs/archive/old-site-2026-12-29/db-exporter-ewshop-handoff-ledger.md`
- `docs/archive/old-site-2026-12-29/db-exporter-request-workflow.md`
- `docs/archive/old-site-2026-12-29/final-snapshot-codex-ticket-plan.md`
- `docs/archive/old-site-2026-12-29/final-snapshot-release-readiness-review.md`
- `docs/archive/old-site-2026-12-29/final-snapshot-import-hygiene-audit.md`

Current result:

1. DB Exporter returned the cleaned definitive response for `DB-CODEX-DEF-*`
   and final accepted snapshot `20260616-210540`.
2. EWShop import/diagnostics/browser QA passed for the final accepted snapshot.
3. No EWShop-owned DB-exporter-response implementation issues are currently
   open.
4. Do not create frontend/API work from this response unless fresh import
   evidence shows EWShop is failing to preserve, serve, or render exported
   generic Codex fields.

Active exporter follow-up:

- `docs/archive/old-site-2026-12-29/db-exporter-ewshop-handoff-ledger.md` - living cross-project
  ledger for EWShop <-> DB Exporter requests, responses, implementation results,
  and open follow-ups. Read this first for DB Exporter handoff,
  exporter-response, exporter-follow-up, final snapshot, import/adoption, or
  metadata backlog work.
- `docs/archive/old-site-2026-12-29/db-exporter-request-workflow.md` - lightweight checklist and
  prompt templates for drafting exporter requests and structured exporter
  responses after checking the ledger.
- `docs/archive/old-site-2026-12-29/final-snapshot-codex-ticket-plan.md` - active EWShop ticket
  plan for final snapshot Codex compatibility work. Start there when deciding
  which public Codex category needs the next small frontend/fullstack slice.
- `docs/archive/old-site-2026-12-29/final-snapshot-ticket-execution-playbook.md` - lightweight
  execution workflow for `FS-CODEX-*` tickets.
- `docs/archive/old-site-2026-12-29/final-snapshot-release-readiness-review.md` - release readiness
  assessment for the current final snapshot adoption cycle. Post-deploy
  verification on 2026-06-24 changed the status to do-not-release until
  production `/api/codex` compression and `/api/data-freshness` availability are
  fixed.
- `docs/archive/old-site-2026-12-29/db-exporter-ability-metadata-handoff.md` - focused Ability
  metadata cleanup request for noisy `Combat role` assignments and explicit
  ability ownership metadata. This is exporter-owned follow-up, not an
  EWShop-owned DB-exporter-response implementation blocker.
- `docs/archive/old-site-2026-12-29/db-exporter-codex-vs-rich-contract-summary.md` - active
  DB-exporter-facing contract packet for deciding what belongs in rich/domain
  source-truth exports versus Codex projection exports.
- `docs/archive/old-site-2026-12-29/codex-rich-vs-codex-import-architecture-decision.md` - active
  EWShop architecture decision for Codex export vs rich/domain import ownership.
- `docs/archive/old-site-2026-12-29/codex-rich-enrichment-decision-template.md` - required gate
  before any new Codex rich-import resolver. `CODEX-RICH-001` and
  `CODEX-RICH-002` proved the architecture, but future resolver work should not
  proceed unless player value clearly justifies the docs/tests/code cost.

Current decisions to preserve:

- `resources`, `councilorEffects`, `partnerEffects`, and `traits` remain
  top-level shallow reference categories.
- Modifiers remain hidden from top-level navigation and may only be reached by
  search or exact links.
- Victory Paths and Victory Conditions are local/dev-visible Codex categories:
  keep their imports and direct routes available for QA, but hide them from
  public top-level navigation until their missing/friendly-presentation issues
  are resolved. `FS-CODEX-014 - Victory Data Quality Investigation` found that
  `Master` appears as a Victory path value for Supremacy and Insights, but no
  matching `VictoryPath_*` public entry/reference exists in
  `victorypaths-codex`. This is not an EWShop import/config issue; DB Exporter
  should clarify whether `Master` is public and either emit a public Victory
  Path row/exact refs or mark/document it as non-public.
- Thin/plain entries are not EWShop bugs when DB Exporter marked their richer
  data unavailable, unsafe, runtime-only, obsolete, internal, or deferred.
- `Population_Aspect` should keep `Unlocks Nutrient Extractor` plain because
  `Aspect_DistrictImprovement_00` is not a current public Codex target.
- Deprecated `[DEPRECATED]` bonus/modifier rows should not import as public
  Codex pages.
- ResourceDeposit/POI pages remain product/export-scope deferred.
- Surrender/tribute values for `Treaty_AskToSurrender` and
  `Treaty_ProposeSurrender` remain runtime-only for static Codex export.

DB Exporter archived historical context:

- `docs/archive/codex/db-exporter-codex-metadata-handoff-2026-06-10.md`
- `docs/archive/codex/db-exporter-codex-reference-kinds-handoff-2026-06-10.md`
- `docs/archive/codex/codex-metadata-adoption-audit-2026-06-11.md`
- `docs/archive/codex/completed-2026-06-23-db-exporter-response-records/`
- `docs/archive/codex/superseded-2026-06-16-db-exporter-definitive-response/`
- `docs/archive/codex/superseded-2026-06-13-exporter-packet-inputs/`

## P0 - Codex Premium UI Work

Owner: EWShop frontend/product.

Status: superseded on 2026-12-28. The look of the whole site follows [DESIGN.md](../DESIGN.md).

Start here, in order:

1. `docs/archive/old-site-2026-12-29/codex-premium-ui-design-baseline.md`
2. `docs/archive/old-site-2026-12-29/codex-premium-ui-ticket-plan.md`

Next implementation ticket:

- `EW-CODEX-UI-005` - Ability/Status refinement reintroduction.

Current rules:

- Browser/visual QA is user-owned unless explicitly requested.
- The stashed Ability/Status filter work must not be committed as-is.
- Keep direct category access for 4X players.
- Do not promote Modifiers.
- Do not touch backend/import/exporter contracts for UI tickets.
- `EW-CODEX-UI-002` is deferred after rejected tiny CSS-only landing polish.
- `EW-CODEX-UI-003` is covered by the accepted compact category shelf behavior
  from `EW-CODEX-UI-001`.
- The compact category shelf is navigation, not analytics: keep it count-free
  while preserving counts in landing cards, overview headers, and search.
- Actions use compact Action Archive mode: Type rail (`All`, `Action`,
  `Faction`, `Empire`, `Constructible`, `Terraforming`, `Army`) plus shallow
  reference-style rows/details. Mechanic-first Action rows are rejected for the
  current snapshot because exported Action mechanics are too modifier-heavy and
  implementation-oriented; archive rows should only show exported description or
  `Effects` text when present.
- Factions, minor factions and treaties are no Codex categories any more: they
  have the page `/factions`, and their old addresses lead there. In the Codex
  they stay in the search and as links.
- Districts, improvements, resources and their Extractors are no Codex categories
  any more: they have the page `/cities`, and their old addresses lead there. In
  the Codex they stay in the search and as links.
- Heroes and equipment are no Codex categories any more: they have the page
  `/heroes`, and their old addresses lead there. In the Codex they stay in the
  search and as links.
- Quests are no Codex category any more: they have the page `/quests`, and their
  old addresses lead there. In the Codex they stay in the search and as links.
- Units use compact Unit Archive mode: Class/Faction/Tier rail plus stat-grid
  comparison rows, Faction/Class/Tier metadata, and compact exact granted
  ability links where references resolve. Rich evolution-chain UI remains
  deferred until explicit Codex evolution metadata exists. `CODEX-RICH-002`
  adds Unit detail-only previous/evolves-into links from the existing rich Unit
  store when exact public Codex Unit targets resolve; archive rows and `/units`
  remain unchanged. Do not expand rich Unit enrichment without using the
  decision template.
- `EW-CODEX-UI-004A` is implemented in commit `92e94047`: Partner Effects and
  Councilor Effects overview routes use centered full-width reference overview
  layout.
- Traits use a compact Trait Archive mode: Type rail (`All`, `Faction`,
  `Protectorate`) plus reference-style rows; selected Trait entries and
  search-active Traits stay split-layout.
- Tech uses compact Technology Archive support inside Codex: Era/Quadrant/Faction
  rail, effect-first rows, compact exact `Unlocks:` links, and quiet
  Era/Quadrant/Faction metadata. The dedicated `/tech` route remains the
  route-owned progression explorer. `CODEX-RICH-001` adds Tech detail-only
  prerequisite links from the existing rich Tech store when exact public Codex
  Tech targets resolve; archive rows and `/tech` remain unchanged. Do not expand
  rich Tech enrichment without using the decision template.
- Future full-width shallow categories must be added deliberately to the
  explicit frontend allow-list.
- Final snapshot Codex compatibility follow-up is tracked in
  `docs/archive/old-site-2026-12-29/final-snapshot-codex-ticket-plan.md`; Victory Paths/Conditions
  remain local-only after `FS-CODEX-014` pending the `Master` Victory Path
  exporter clarification and any later presentation review. Do not mechanically
  adopt exported fields unless they improve player planning, comparison,
  discovery, or trust.
- `FS-CODEX-015 - Release Readiness Review` is the current release assessment
  for the post-handoff adoption cycle.
- Production is populated through Admin Import, not `local-imports/`. Any
  prod-ready frontend enrichment that depends on rich APIs must have a working
  Admin Import path and populated target APIs.
- No `EW-CODEX-UI-006` ticket is currently defined.

## P0 - Routing And SEO Documentation Cleanup

Owner: EWShop.

Status: completed for the current documentation pass.

Current result:

1. `docs/archive/old-site-2026-12-29/routing-diagnosis.md` is a historical diagnosis and completed
   cleanup record.
2. `docs/archive/old-site-2026-12-29/seo-backend-review.md` is a historical review and completed
   cleanup record.
3. `docs/frontend/public-route-contract.md` remains the active public route
   ownership matrix.
4. No implementation change is needed from the current doc cleanup.

## P2 - Local Visual Polish Only Where We Are Working

Owner: EWShop frontend.

Status: site-wide visual cohesion is not a good standalone project right now.

Actionable next items:

1. Do not do a broad site-wide visual pass.
2. When touching a route or component for product work, apply small local visual
   polish that follows existing direction.
3. Keep changes bounded and screenshot-verified.
4. Leave global token systems alone unless a local change clearly needs them.

## Out Of Scope For Now

- Unit art.
- Large site-wide restyling passes.
