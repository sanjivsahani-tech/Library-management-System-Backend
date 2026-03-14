# Future Microservice Split Plan

## Phase 1

Extract read-heavy or integration-heavy modules first:

- Notification Service
- Report Service

Why:

- They depend on events and read models more than synchronous write transactions.
- They can move out with the least data consistency risk.

## Phase 2

Extract business workflows with clear ownership:

- Catalog Service
- Member Service

Why:

- They own stable reference data.
- They are consumed by other services mostly through IDs and lookups.

## Phase 3

Extract transaction-heavy services:

- Circulation Service
- Reservation Service
- Fine Service

Why:

- These services are tightly coupled today and should move after contracts and events are stable.

## Phase 4

Extract Auth separately if needed:

- Auth Service

Why:

- It is cross-cutting and often benefits from separate scaling, security policies, and token lifecycle management.

## Transition rules

- Keep service-owned collections strict from day one
- Replace direct model access with internal contracts before extraction
- Introduce an outbox pattern before external messaging
- Move one service at a time behind its own API boundary
