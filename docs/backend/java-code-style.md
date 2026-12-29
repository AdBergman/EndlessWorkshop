# Backend Java Style Guide

> **Describes the site before the rebuild.** Its code is deleted on `main` and kept under the tag `old-world`. Today: [Architecture of the rebuild](rebuild-architecture.md).

Guidance for humans and AI agents working on EWShop backend Java. This is not
enforced by Checkstyle, Spotless, Qodana, or formatter rules.

For backend architecture boundaries, package ownership, task-based testing, file
size thresholds, and runtime guidance, read
`docs/backend/backend-architecture-and-testing-guidelines.md` first.

## Core Style

- Prefer explicit Java over generated or hidden behavior.
- Lombok's `@Builder` on records is welcome, so that every part is named. Avoid the rest of Lombok, MapStruct, broad converters, broad annotation policies, and clever framework magic unless explicitly approved.
- Keep changes small, local, readable, and aligned with existing patterns.

## Layer Boundaries

```text
api -> facade -> domain <- infrastructure
```

- Controllers handle HTTP and stay thin.
- Facades orchestrate use cases and map DTOs.
- Domain owns business rules, invariants, and defensive normalization.
- Infrastructure owns JPA, repositories, persistence mapping, and database details.
- Do not move HTTP, JSON importer, or JPA concerns into domain code.

## Naming

- Use meaningful names at method boundaries and in multi-line logic.
- Prefer `tech`, `techDto`, `snapshot`, `entity`, `candidate`, and `entry`.
- Avoid `t`, `s`, `e`, and similar one-letter names outside tiny local lambdas.
- Short names are acceptable only when a longer lambda name makes a tiny stream harder to read.

## Importer And Null Handling

- Upstream exporter data is not trusted.
- Import DTOs tolerate unknown exporter fields globally; validation belongs in importer mapping/policy.
- Prefer explicit guards and validation over optimistic assumptions.
- `@Nullable` is acceptable only for intentional null contracts.
- Avoid broad `@NullMarked` unless the project adopts a formal nullness policy.
- Annotations document contracts; they do not replace importer validation.
- Bad importer data should fail or skip deliberately, with useful errors or logs.
- Import facades map, diagnose, and orchestrate; domain services decide import and content visibility policy; infrastructure persists accepted snapshots and owns DB mechanics.
- The live game accepts arbitrary major, minor, and alternate faction keys. Never use enums or release allow-lists to determine faction eligibility; enums may supply legacy aliases and asset names.
- Keep explicit visibility/prototype/placeholder/internal flags and garbage markers filtered. Validate malformed snapshots before persistence; partial failures must not prune previously imported content.
- Tech availability derives from imported faction traits and affinities. Import rich factions before tech; the legacy trait map is only a bootstrap for installations with no major faction dataset.

## DTOs And Mappers

- Facade response DTOs are the backend/frontend API contract.
- DTOs should contain fields the backend/API actually needs.
- Do not add exporter fields to DTOs just because they exist in JSON.
- Keep import command snapshots separate from public API response DTOs.
- Mappers should be explicit, predictable, and easy to debug.
- Prefer domain builders when constructor length hurts readability.

## Refactoring Signals

- Class length is a review signal, not a hard rule.
- Consider splitting when a class has multiple reasons to change, mixes responsibilities, or makes tests hard to read.
- Do not split classes purely to satisfy a line-count rule.
- Prefer behavior-based extraction over mechanical helper-class extraction.

## AI Review Checklist

Before committing AI-generated backend code, check for:

- vague names,
- unnecessary annotations,
- excessive comments,
- DTO field creep,
- hidden framework magic,
- untested importer/API contract changes,
- weaker defensive data handling,
- long methods or classes with mixed responsibilities.

## Known Review Areas

- SEO backend code should be reviewed against this guide before more feature work or refactoring, especially rendering, audit/report generation, regeneration orchestration, and generated-output tests.
- Quest Explorer backend code should be reviewed carefully before more feature work or refactoring, especially progression projection, diagnostics, import mapping, persistence mapping, and large nested models.
- These areas are not immediate refactor targets. Split them only behind focused tests and clear behavior boundaries.
