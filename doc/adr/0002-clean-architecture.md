# ADR 0002: Clean Architecture & DDD-Lite Structure

## Status

Approved

## Context

The WealthAI Sprint Planner must scale to support many upcoming enterprise-grade features (SSO, Jira/DevOps integration, AI Estimation assistant, Retrospectives, Story management) without code degradation. We need a clear separation of concerns, high testability, and decoupling from framework-specific and database-specific libraries.

## Decision

We adopt Clean Architecture combined with Domain-Driven Design (DDD-Lite) principles. The code is structured into modules under `src/modules/`.

Each module contains:

1. **domain**: Entities, Value Objects, Domain Events, and Repository Interfaces (no external dependencies, pure business logic).
2. **application**: Use cases, service orchestrators, Command/Query handlers (defines application actions).
3. **infrastructure**: Prisma models, external API clients, concrete Repository implementations, frameworks configurations.
4. **presentation**: Client UI components, custom React hooks, state management (Zustand client slices).

Globally:

- `/src/app`: Page routing, Next.js layout configurations.
- `/src/shared`: Common utilities, schemas, and shared types.
- `/src/infrastructure`: Global configurations (env validation, database clients).

Dependencies flow inward: `presentation` -> `application` -> `domain` and `infrastructure` -> `domain` (implementing repository interfaces). We use Dependency Inversion so that use cases only know about interfaces, not concrete implementations.

## Consequences

- Business logic is completely isolated from Next.js APIs and database adapters. We can test domain entities and use cases using simple unit tests without mocking databases.
- Adding a feature like "Jira Integration" involves creating a new module or adding a service in `application` and an external adapter in `infrastructure`, without modifying core planning logic.
- Developer onboarding requires understanding the 4-layer architecture, which is a trade-off for longevity and maintainability.
