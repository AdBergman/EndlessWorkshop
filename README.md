# EWShop

EWShop is an independent backend-focused project built with Java and Spring Boot.

The project is designed to resemble a production-grade backend system and serves as a place to explore architecture, API design, persistence, testing, and operational concerns in a realistic setting.

It is intentionally pragmatic rather than theoretical, and optimized for clarity, maintainability, and long-term evolution.

---

## Purpose of the project

EWShop exists to demonstrate:

- Backend architecture and layering in a real Spring Boot application
- Clear separation of responsibilities between API, application, domain, and infrastructure
- REST API design and DTO boundaries
- Persistence with SQLite (production) and H2 (development), with schema evolution using Flyway
- Testing strategies aligned with architectural boundaries
- Operational considerations such as logging, caching, and database cost-awareness

The project originated from a series of Spring Boot experiments and prototypes, and later evolved into a more cohesive application. The current domain is inspired by the Endless Legend universe, but the architectural decisions are domain-agnostic.

---

## Tech stack

### Backend
- JDK 26
- Spring Boot
- SQLite (production; site.sqlite on the site server)
- JPA / Hibernate
- Flyway
- JUnit 5
- Maven

### Frontend
- React
- Vite
- Node 24

### Infrastructure & tooling
- Docker (multi-stage builds)
- CI-friendly build setup
- SQLite file on the site's own server, backed up nightly

---

## Architectural overview

EWShop is implemented as a **modular monolith with strict layering**.

It borrows ideas from hexagonal architecture (clear boundaries, dependency direction, isolation of infrastructure) without enforcing ports-and-adapters everywhere.

The application is deployed as a single Spring Boot service, but internal module boundaries are treated as architectural constraints.

### Dependency direction (strict)

```
api → facade → domain ← infrastructure
```

Dependencies always point inward toward the domain.

Lower-level modules must not depend on higher-level modules.
Infrastructure implements details required by the domain, not the other way around.

If the system ever grows beyond a single service, these boundaries are intended to make extraction straightforward.

---

## High-level data flow

```
External JSON Export (Game Mod)
        ↓
Ingestion / Mapping
        ↓
Domain Model (PostgreSQL)
        ↓
Facade Layer (DTOs, aggregation)
        ↓
HTTP API
        ↓
Consumers (Frontend, tools, planners)
```

Key characteristics:
- Upstream data formats are not trusted to be stable
- Domain models are normalized and defensive
- Read-heavy access patterns dominate
- Latency-sensitive paths avoid unnecessary database access

---

## Module responsibilities

### api
**Responsibility:** HTTP boundary and request/response handling.

Contains:
- REST controllers
- API validation
- Global exception-to-response mapping

Design principles:
- Controllers are thin
- No business logic
- No direct persistence access

---

### facade
**Responsibility:** Application-facing orchestration and DTO mapping.

Contains:
- Facade services invoked by controllers
- Domain-to-DTO mapping
- HTTP-specific request/response DTOs
- Aggregation and read-model shaping
- Coordination across domain services

This layer prevents domain objects from becoming API contracts and allows multiple representations over the same domain.

---

### domain
**Responsibility:** Core business logic and domain concepts.

Contains:
- Domain services
- Aggregates and value objects
- Domain invariants and validation

Design principles:
- Free of HTTP concerns
- Free of infrastructure details
- Focused on behavior rather than persistence mechanics

This is a pragmatic Spring-managed domain, not a framework-free core. Domain
services may use Spring service, transaction, and cache annotations where they
match established project conventions.

---

### infrastructure
**Responsibility:** Technical implementation details.

Contains:
- JPA entities and repositories
- Database adapters
- Infrastructure-specific mappers

Special considerations:
- The site database is one SQLite file (site.sqlite) on the site server
- Repeated reads are served from in-memory caches
- There are no cache warmers or scheduled database jobs

---

### app
**Responsibility:** Application assembly, runtime-edge use cases, and wiring.

Contains:
- Spring Boot entry point
- Configuration and component scanning
- Profile-specific and cross-cutting configuration
- Generated SEO orchestration
- Local development startup import orchestration

This module should not absorb domain policy. It owns runtime concerns that sit
at the edge of the running Spring Boot service.

---

## Cross-cutting concerns

### Logging
- Centralized request logging via filters
- Global exception handling
- Duration logging for scheduled jobs and cache paths
- Logging designed not to trigger database connections

### Caching
Caching is used deliberately for read-heavy reference data.

Where it provides clear value, data is cached to:
- Reduce unnecessary database usage (important on serverless/free-tier environments)
- Improve response times for repeated reads
- Keep read paths predictable

Cache placement is treated as an architectural decision rather than a convenience.

### Database migrations
- Flyway manages schema migrations
- Validation runs on startup and during integration tests
- Failing fast is preferred over silent drift

---

## Testing strategy

The testing approach mirrors the architecture:

- Facade integration tests validate real wiring across layers
- Domain tests exist where behavior is non-trivial
- Infrastructure tests focus on mappings and persistence edge cases
- API tests validate request/response behavior without touching the database

This avoids redundant tests while keeping feedback fast.

---

## Local development

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs at: http://localhost:5173

### Generated SEO output
- Local development keeps the default `generated-seo/` directory at the repo root.
- Production should set `SEO_OUTPUT_DIR=/app/generated-seo` and mount a persistent host path such as `/var/lib/ewshop/generated-seo` into that container path.
- After using the admin SEO regeneration action, verify persistence by redeploying or restarting the container and then checking that `/tech/workshop/` still serves the generated page and that the host directory still contains `tech/workshop/index.html` and `sitemap.xml`.

### Codex Token Audit (Dev Only)
This audit helps find missing Codex token/icon mappings by scanning raw `displayName` and `descriptionLines` data before the UI hides unknown bracket tokens.

1. Run the frontend in dev mode.
2. Open: http://localhost:5173/codex?codexAudit=1
3. The file `codex-token-audit.txt` will download automatically.

This only works in development and has no effect in production.

Environment:
```
VITE_API_BASE_URL=http://localhost:8080/api
```

### Backend
```bash
./mvnw -B clean package
./mvnw -pl app spring-boot:run
```
Runs at: http://localhost:8080

Example endpoints:
- /api/techs
- /api/districts
- /api/improvements
- /api/builds

---

## Docker

### Build image
```bash
docker build -t ewshop-app .
```

### Run container
```bash
docker run -p 8080:8080 ewshop-app
```

Application available at: http://localhost:8080

The Docker build uses a multi-stage setup:
- Node 24 for building the React frontend
- Maven + Temurin JDK 26 for building the Spring Boot JAR
- Temurin JDK 26 runtime for execution
- Frontend assets copied into Spring Boot /static

---

## Project status

- Actively developed
- Not currently open for external contributions

Licensing may be revisited in the future.

---

## Summary

EWShop prioritizes:
- Clarity over cleverness
- Real-world constraints over theoretical purity
- Maintainability over premature distribution

This README is descriptive rather than prescriptive. As the architecture evolves, this document is expected to evolve with it.
