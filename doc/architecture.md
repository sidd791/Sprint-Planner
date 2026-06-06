# WealthAI Sprint Planner Architecture Overview

This document describes the architectural layout, modules, real-time communication flows, and design patterns used in the WealthAI Sprint Planner.

## Directory Structure

We use a modular layout where domain modules are separated from routing and frameworks.

- `/src/app`: Page components and layouts (Next.js App Router).
- `/src/modules`: Layered modules representing core bounded contexts:
  - `room`: Manages room creation, lifecycle, and config.
  - `participant`: Tracks user attendance, naming, and roles.
  - `voting`: Organizes active voting rounds, card choices, and vote history.
- `/src/shared`: Global cross-cutting structures:
  - Types, socket event schemas, client utilities.
- `/src/infrastructure`: Project config and client initializers.

## Layered Module Layout

Within each module under `src/modules/`, files are divided into layers:

1. **Domain Layer** (`domain/`):
   - Contains domain Entities and Value Objects (e.g., `Room`, `Vote`).
   - Defines interfaces for Repositories (e.g., `IRoomRepository`).
   - Decoupled from external libraries.
2. **Application Layer** (`application/`):
   - Orchestrates domain entities to solve use cases.
   - Example: `CreateRoomUseCase` coordinates instantiating a Room entity and saving it via `IRoomRepository`.
3. **Infrastructure Layer** (`infrastructure/`):
   - Integrates concrete database adapters (e.g., `PrismaRoomRepository` matching `IRoomRepository`).
   - Integrates third-party APIs (Jira, DevOps).
4. **Presentation Layer** (`presentation/`):
   - React components, Hooks, and client state managers (Zustand).

## Realtime Sequence

The real-time room communication is built on Socket.IO:

```mermaid
sequenceDiagram
    participant User as Participant Client
    participant Server as Custom Express Server
    participant DB as PostgreSQL (Prisma)

    User->>Server: joinRoom { roomCode, displayName }
    Server->>DB: Find/Create Participant
    DB-->>Server: Participant Saved
    Server->>User: roomStateUpdated (Full Room state)
    Server-->>Other Users: roomStateUpdated (Participant joined list)

    User->>Server: submitVote { roomCode, roundId, value }
    Server->>DB: Save/Update Vote
    DB-->>Server: Vote Saved
    Server-->>All Users: roomStateUpdated (Participant X voted)
```

## Future Extension Architecture

To support future features:

- **SSO/Auth**: Drop Auth adapters under `src/infrastructure/auth/` and consume via middleware in `src/app/`.
- **Jira/Azure DevOps**: Add integrations under `src/modules/integration/` or as infrastructure adapters, conforming to repository interfaces defined in `voting/domain`.
- **AI Estimation Assistant**: Create an application service inside the `voting` module that queries a LLM agent adapter in `infrastructure`, running background updates via WebSockets.
