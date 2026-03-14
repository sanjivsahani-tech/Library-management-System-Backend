# Library Management System Backend

Production-oriented backend starter for a Library Management System built with Node.js, Express.js, MongoDB, Mongoose, and TypeScript in a mini-services style.

## Stack

- Node.js 20+
- Express.js
- MongoDB + Mongoose
- TypeScript
- JWT authentication
- Pino logging

## Architecture

The codebase is structured as a modular monolith with service boundaries that map cleanly to future microservices:

- Auth
- Member
- Catalog
- Circulation
- Reservation
- Fine
- Notification
- Report

Each service owns its own model, repository, service, controller, route, and validation layer.

## Setup

1. Copy `.env.example` to `.env`.
2. Update MongoDB and JWT values.
3. Install dependencies:

```bash
npm install
```

4. Start the API in development:

```bash
npm run dev
```

5. Typecheck and build:

```bash
npm run typecheck
npm run build
```

## Seed Data

Create or update the admin user:

```bash
npm run seed:admin
```

Create sample categories, members, books, and the admin user:

```bash
npm run seed
```

Seed credentials are controlled through:

- `SEED_ADMIN_EMAIL`
- `SEED_ADMIN_PASSWORD`

## Docker

Run the API and MongoDB with Docker Compose:

```bash
npm run docker:up
```

Stop containers:

```bash
npm run docker:down
```

## API Base URL

- Local: `http://localhost:4000/api/v1`

## Key Endpoints

- `POST /auth/login`
- `GET /members`
- `GET /catalog/books`
- `POST /circulation/transactions`
- `POST /reservations`
- `GET /fines`
- `GET /notifications`
- `GET /reports/dashboard`

## Docs

- API testing notes: [`docs/api-testing-notes.md`](docs/api-testing-notes.md)
- Frontend validation reference: [`docs/frontend-api-validation-reference.md`](docs/frontend-api-validation-reference.md)
- Frontend validation constants example: [`docs/frontend-validation-constants-example.ts`](docs/frontend-validation-constants-example.ts)
- Frontend API integration KT: [`docs/frontend-api-integration-kt.md`](docs/frontend-api-integration-kt.md)
- Deployment notes: [`docs/deployment-notes.md`](docs/deployment-notes.md)
- Microservice split plan: [`docs/future-microservice-split-plan.md`](docs/future-microservice-split-plan.md)
- Postman collection: [`docs/postman/library-management.postman_collection.json`](docs/postman/library-management.postman_collection.json)
