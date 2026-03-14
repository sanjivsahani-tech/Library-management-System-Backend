# API Testing Notes

## Recommended test flow

1. Seed an admin user with `npm run seed:admin`.
2. Log in through `POST /api/v1/auth/login`.
3. Reuse the returned JWT for all protected endpoints.
4. Validate the happy path first:
   - create member
   - create category
   - create book
   - issue book
   - return book
5. Validate business rule failures:
   - issue unavailable book
   - reserve available book when policy blocks it
   - pay more than outstanding fine

## Suggested automated test layers

- Unit tests for service-layer business rules
- Integration tests for repositories and MongoDB transactions
- API tests for auth, catalog, circulation, reservation, fine, and report flows

## Smoke test checklist

- `GET /api/v1/health`
- `POST /api/v1/auth/login`
- `GET /api/v1/catalog/books`
- `GET /api/v1/reports/dashboard`

## Data-reset strategy

- Use a dedicated test database
- Seed only minimum fixtures
- Clean collections between test suites
- Prefer deterministic fixture IDs for API tests
