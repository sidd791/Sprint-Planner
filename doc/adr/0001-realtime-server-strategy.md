# ADR 0001: Realtime Server Strategy

## Status

Approved

## Context

WealthAI Sprint Planner requires real-time bi-directional synchronization for:

- Room presence (tracking users joining and leaving rooms).
- Voting round creation, voting actions, and vote clearing.
- Real-time revealing of results to all room participants simultaneously.

Next.js 15 App Router standard API endpoints (Route Handlers) are built to run as serverless functions (stateless, short-lived executions). They do not support persistent stateful connections like WebSockets natively, nor do standard serverless runtime platforms (e.g. Vercel) keep WebSocket connections open without external services (e.g. Pusher, Ably).

## Decision

We will run a custom Next.js server (`server.ts`) written in TypeScript using Express and Socket.IO.

This custom server:

1. Boots the Next.js compilation handler using the official `next({ dev })` compiler API.
2. Integrates an Express web server that handles standard Next.js request delegation.
3. Attaches a `socket.io` Server instance to the HTTP server, running on the same port.
4. Allows us to easily listen to and emit state changes in-memory or scale using a Redis adapter later.

## Consequences

- **Local Dev Experience**: Running the application requires booting with `npm run dev` (which executes `tsx server.ts`).
- **Production Deployment**: Deployment will run the standard built application inside a Node environment running `tsx server.ts` rather than serverless functions.
- **Dependency coupling**: Socket.IO events are defined in `src/shared/types/socket-events.ts` and imported by both the client socket-client layer and the custom Express server, maintaining type-safety across the network boundary.
