# Frontend API Validation Reference

Frontend developers ke liye yeh document current backend validation rules ka practical reference hai. Isko forms, client-side validation, request builders, and API integration flows me directly use kiya ja sakta hai.

Base URL:

- `/api/v1`

## Common Rules

### Auth

- Protected APIs me `Authorization: Bearer <token>` required hai.
- Most admin operations ke liye role `ADMIN` ya `LIBRARIAN` chahiye.

### Common formats

- `ObjectId`:
  - type: `string`
  - regex: `^[a-f\\d]{24}$` with case-insensitive match
- `ISO Date`:
  - frontend se ISO string bhejna best hai, example: `2026-03-15T10:00:00.000Z`
- Pagination:
  - `page`: integer, min `1`, default `1`
  - `limit`: integer, min `1`, max `100`, default `10`

### Common error response

Backend validation fail hone par response shape typically:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": {
      "context": [
        {
          "source": "body",
          "path": "email",
          "message": "Invalid email",
          "code": "invalid_string"
        }
      ]
    }
  },
  "meta": {
    "requestId": "..."
  }
}
```

## Reusable Frontend Validation Rules

### Email

- type: `string`
- backend behavior: trimmed + lowercase
- must be valid email

### Password

- min length: `8`
- max length: `72`
- must contain:
  - at least `1` letter
  - at least `1` number
- regex:

```txt
^(?=.*[A-Za-z])(?=.*\d).+$
```

### Member Code

- min length: `4`
- max length: `40`
- backend behavior: uppercase
- allowed:
  - letters
  - numbers
  - hyphen
- regex:

```txt
^[A-Z0-9-]+$
```

### Slug

- min length: `2`
- max length: `80`
- lowercase only
- allowed:
  - lowercase letters
  - numbers
  - hyphen
- regex:

```txt
^[a-z0-9]+(?:-[a-z0-9]+)*$
```

### ISBN

- min length: `10`
- max length: `32`
- backend behavior: uppercase
- allowed:
  - letters
  - numbers
  - hyphen
- regex:

```txt
^[A-Z0-9-]+$
```

## 1. Auth Service

### POST `/auth/login`

Auth:

- Public

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `email` | string | Yes | valid email, trimmed, lowercase |
| `password` | string | Yes | min `1` |

### POST `/auth/register`

Auth:

- Optional auth
- Usually used by bootstrap admin or internal automation

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `email` | string | Yes | valid email, trimmed, lowercase |
| `password` | string | Yes | min `8`, max `72`, at least one letter and one number |
| `roles` | string[] | No | enum: `ADMIN`, `LIBRARIAN`; min `1`, max `2` |
| `status` | string | No | enum: `ACTIVE`, `LOCKED`, `DISABLED` |

### GET `/auth/me`

Auth:

- Required

Validation:

- no params
- no query
- no body

## 2. Member Service

### Enums

- `membershipType`: `PUBLIC`, `STUDENT`, `FACULTY`, `STAFF`
- `status`: `ACTIVE`, `INACTIVE`
- `sortBy`: `createdAt`, `updatedAt`, `firstName`, `memberCode`
- `sortOrder`: `asc`, `desc`

### GET `/members`

Auth:

- `ADMIN`, `LIBRARIAN`

Query:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `search` | string | No | min `1`, max `100` |
| `status` | string | No | enum: `ACTIVE`, `INACTIVE` |
| `membershipType` | string | No | enum: `PUBLIC`, `STUDENT`, `FACULTY`, `STAFF` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `firstName`, `memberCode` |
| `sortOrder` | string | No | enum: `asc`, `desc` |

### POST `/members`

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `userId` | string | No | valid `ObjectId` |
| `memberCode` | string | No | min `4`, max `40`, regex `^[A-Z0-9-]+$`, uppercase |
| `firstName` | string | Yes | min `2`, max `50` |
| `lastName` | string | Yes | min `2`, max `50` |
| `email` | string | Yes | valid email, max `120`, lowercase |
| `phone` | string | No | min `7`, max `20` |
| `membershipType` | string | No | enum: `PUBLIC`, `STUDENT`, `FACULTY`, `STAFF` |
| `status` | string | No | enum: `ACTIVE`, `INACTIVE` |
| `joinedAt` | date | No | valid date |
| `notes` | string | No | max `500` |
| `address.line1` | string | No | max `120` |
| `address.line2` | string | No | max `120` |
| `address.city` | string | No | max `60` |
| `address.state` | string | No | max `60` |
| `address.postalCode` | string | No | max `20` |
| `address.country` | string | No | max `60` |

Address note:

- `address` bhejne par at least ek nested field required hai.

### GET `/members/:memberId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `memberId` | string | Yes | valid `ObjectId` |

### PATCH `/members/:memberId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `memberId` | string | Yes | valid `ObjectId` |

Body:

- `POST /members` ke same fields allowed hain
- but at least `1` field required

### PATCH `/members/:memberId/status`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `memberId` | string | Yes | valid `ObjectId` |

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `status` | string | Yes | enum: `ACTIVE`, `INACTIVE` |

### DELETE `/members/:memberId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `memberId` | string | Yes | valid `ObjectId` |

## 3. Catalog Service

### Category enums

- `status`: `ACTIVE`, `INACTIVE`
- `sortBy`: `createdAt`, `updatedAt`, `name`, `sortOrder`
- `sortOrder`: `asc`, `desc`

### Book enums

- `status`: `ACTIVE`, `INACTIVE`, `ARCHIVED`
- `availability`: `available`, `unavailable`
- `sortBy`: `createdAt`, `updatedAt`, `title`, `publishedYear`, `availableCopies`, `totalCopies`
- `sortOrder`: `asc`, `desc`

### GET `/catalog/categories`

Query:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, max `100`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `search` | string | No | min `1`, max `100` |
| `status` | string | No | enum: `ACTIVE`, `INACTIVE` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `name`, `sortOrder` |
| `sortOrder` | string | No | enum: `asc`, `desc` |

### POST `/catalog/categories`

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `name` | string | Yes | min `2`, max `80` |
| `slug` | string | Yes | min `2`, max `80`, slug regex |
| `description` | string | No | max `300` |
| `status` | string | No | enum: `ACTIVE`, `INACTIVE` |
| `sortOrder` | number | No | integer, min `0` |

### PATCH `/catalog/categories/:categoryId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `categoryId` | string | Yes | valid `ObjectId` |

Body:

- same fields as create category
- at least `1` field required

### GET `/catalog/books`

Query:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `search` | string | No | min `1`, max `120` |
| `categoryId` | string | No | valid `ObjectId` |
| `author` | string | No | min `2`, max `80` |
| `availability` | string | No | enum: `available`, `unavailable` |
| `status` | string | No | enum: `ACTIVE`, `INACTIVE`, `ARCHIVED` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `title`, `publishedYear`, `availableCopies`, `totalCopies` |
| `sortOrder` | string | No | enum: `asc`, `desc` |

### POST `/catalog/books`

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `title` | string | Yes | min `2`, max `180` |
| `subtitle` | string | No | max `180` |
| `isbn` | string | No | min `10`, max `32`, ISBN regex, uppercase |
| `authors` | string[] | Yes | min items `1`, max items `10`, each min `2`, max `80`, duplicates removed |
| `categoryIds` | string[] | No | max items `20`, every item valid `ObjectId`, duplicates removed |
| `description` | string | No | max `2000` |
| `publisher` | string | No | max `120` |
| `publishedYear` | number | No | integer, min `1000`, max `9999` |
| `language` | string | No | max `40` |
| `shelfLocation` | string | No | max `60` |
| `tags` | string[] | No | max items `20`, each min `1`, max `40`, lowercased, duplicates removed |
| `totalCopies` | number | Yes | integer, min `0` |
| `availableCopies` | number | No | integer, min `0`, must be `<= totalCopies` |
| `status` | string | No | enum: `ACTIVE`, `INACTIVE`, `ARCHIVED` |

### GET `/catalog/books/:bookId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `bookId` | string | Yes | valid `ObjectId` |

### PATCH `/catalog/books/:bookId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `bookId` | string | Yes | valid `ObjectId` |

Body:

- same fields as create book
- at least `1` field required
- if `totalCopies` and `availableCopies` both given, `availableCopies <= totalCopies`

### DELETE `/catalog/books/:bookId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `bookId` | string | Yes | valid `ObjectId` |

## 4. Circulation Service

### Enums

- `status`: `ISSUED`, `OVERDUE`, `RETURNED`
- `sortBy`: `createdAt`, `updatedAt`, `issueDate`, `dueDate`, `returnDate`
- `sortOrder`: `asc`, `desc`

### GET `/circulation/transactions`

Query:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `memberId` | string | No | valid `ObjectId` |
| `bookId` | string | No | valid `ObjectId` |
| `status` | string | No | enum: `ISSUED`, `OVERDUE`, `RETURNED` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `issueDate`, `dueDate`, `returnDate` |
| `sortOrder` | string | No | enum: `asc`, `desc` |

### GET `/circulation/transactions/overdue`

Query:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `memberId` | string | No | valid `ObjectId` |
| `bookId` | string | No | valid `ObjectId` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `issueDate`, `dueDate`, `returnDate`; default `dueDate` |
| `sortOrder` | string | No | enum: `asc`, `desc`; default `asc` |

### POST `/circulation/transactions`

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `memberId` | string | Yes | valid `ObjectId` |
| `bookId` | string | Yes | valid `ObjectId` |
| `dueDate` | date | No | valid date |
| `loanDays` | number | No | integer, min `1`, max `60` |
| `notes` | string | No | max `500` |
| `maxRenewals` | number | No | integer, min `0`, max `10` |

Rule:

- `dueDate` aur `loanDays` dono ek sath allowed nahi hain

### GET `/circulation/transactions/:transactionId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `transactionId` | string | Yes | valid `ObjectId` |

### POST `/circulation/transactions/:transactionId/return`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `transactionId` | string | Yes | valid `ObjectId` |

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `returnDate` | date | No | valid date |

### POST `/circulation/transactions/:transactionId/renew`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `transactionId` | string | Yes | valid `ObjectId` |

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `dueDate` | date | No | valid date |
| `extendDays` | number | No | integer, min `1`, max `30` |

Rule:

- `dueDate` aur `extendDays` dono ek sath allowed nahi hain

## 5. Reservation Service

### Enums

- `status`: `WAITING`, `CANCELLED`, `FULFILLED`, `EXPIRED`
- `sortBy`: `createdAt`, `updatedAt`, `requestedAt`, `queuePosition`
- `sortOrder`: `asc`, `desc`

### GET `/reservations`

Query:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `memberId` | string | No | valid `ObjectId` |
| `bookId` | string | No | valid `ObjectId` |
| `status` | string | No | enum: `WAITING`, `CANCELLED`, `FULFILLED`, `EXPIRED` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `requestedAt`, `queuePosition` |
| `sortOrder` | string | No | enum: `asc`, `desc` |

### POST `/reservations`

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `memberId` | string | Yes | valid `ObjectId` |
| `bookId` | string | Yes | valid `ObjectId` |
| `notes` | string | No | max `500` |

### GET `/reservations/:reservationId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `reservationId` | string | Yes | valid `ObjectId` |

### POST `/reservations/:reservationId/cancel`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `reservationId` | string | Yes | valid `ObjectId` |

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `reason` | string | No | max `300` |

## 6. Fine Service

### Enums

- `status`: `UNPAID`, `PARTIALLY_PAID`, `PAID`
- `paymentMethod`: `CASH`, `CARD`, `ONLINE`, `OTHER`
- `sortBy`: `createdAt`, `updatedAt`, `calculatedAt`, `amount`, `outstandingAmount`
- `sortOrder`: `asc`, `desc`

### GET `/fines`

Query:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `memberId` | string | No | valid `ObjectId` |
| `transactionId` | string | No | valid `ObjectId` |
| `status` | string | No | enum: `UNPAID`, `PARTIALLY_PAID`, `PAID` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `calculatedAt`, `amount`, `outstandingAmount` |
| `sortOrder` | string | No | enum: `asc`, `desc` |

### GET `/fines/members/:memberId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `memberId` | string | Yes | valid `ObjectId` |

Query:

- same as `GET /fines`
- but `memberId` query expected nahi hai because path param already used

### POST `/fines/transactions/:transactionId/calculate`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `transactionId` | string | Yes | valid `ObjectId` |

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `ratePerDay` | number | No | positive, max `1000` |
| `referenceDate` | date | No | valid date |

### POST `/fines/transactions/:transactionId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `transactionId` | string | Yes | valid `ObjectId` |

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `ratePerDay` | number | No | positive, max `1000` |
| `notes` | string | No | max `500` |

### GET `/fines/:fineId`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `fineId` | string | Yes | valid `ObjectId` |

### PATCH `/fines/:fineId/pay`

Params:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `fineId` | string | Yes | valid `ObjectId` |

Body:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `amount` | number | Yes | positive |
| `paidAt` | date | No | valid date |
| `paymentMethod` | string | Yes | enum: `CASH`, `CARD`, `ONLINE`, `OTHER` |
| `reference` | string | No | max `80` |
| `notes` | string | No | max `300` |

## 7. Notification Service

Current status:

- route-level Zod validation abhi implemented nahi hai
- neeche current payload contract diya gaya hai based on service layer

### Enums

- `type`: `DUE_REMINDER`, `OVERDUE_ALERT`, `RESERVATION_AVAILABLE`, `GENERIC`
- `channel`: `EMAIL`, `SMS`, `IN_APP`
- `status` query contract: `PENDING`, `QUEUED`, `SENT`, `FAILED`, `CANCELLED`
- `sortBy` query contract: `createdAt`, `updatedAt`, `scheduledFor`, `sentAt`
- `sortOrder`: `asc`, `desc`

### GET `/notifications`

Recommended query contract:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `page` | number | No | integer, min `1`, default `1` |
| `limit` | number | No | integer, min `1`, max `100`, default `10` |
| `type` | string | No | enum notification type |
| `channel` | string | No | enum notification channel |
| `status` | string | No | enum notification status |
| `memberId` | string | No | valid `ObjectId` |
| `userId` | string | No | valid `ObjectId` |
| `sortBy` | string | No | enum: `createdAt`, `updatedAt`, `scheduledFor`, `sentAt` |
| `sortOrder` | string | No | enum: `asc`, `desc` |

### POST `/notifications`

Recommended body contract:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `type` | string | Yes | enum: `DUE_REMINDER`, `OVERDUE_ALERT`, `RESERVATION_AVAILABLE`, `GENERIC` |
| `channel` | string | Yes | enum: `EMAIL`, `SMS`, `IN_APP` |
| `userId` | string | No | valid `ObjectId` |
| `memberId` | string | No | valid `ObjectId` |
| `recipient.email` | string | Conditionally | valid email |
| `recipient.phone` | string | Conditionally | phone string |
| `recipient.displayName` | string | No | recommended max `120` |
| `subject` | string | No | recommended max `180` |
| `message` | string | Yes | recommended max `2000` |
| `payload` | object | No | free-form metadata |
| `scheduledFor` | date | No | valid date |

Important rule:

- `recipient.email` ya `recipient.phone` me se at least ek required hai

### GET `/notifications/:notificationId`

Params contract:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `notificationId` | string | Yes | valid `ObjectId` recommended |

## 8. Report Service

Current status:

- route-level Zod validation abhi implemented nahi hai
- query contract controller/service behavior ke basis par defined hai

### GET `/reports/dashboard`

### GET `/reports/summary`

### GET `/reports/summary/circulation`

### GET `/reports/summary/fines`

Common query contract for all report endpoints:

| Field | Type | Required | Rules |
|---|---|---:|---|
| `from` | date string | No | valid ISO date string |
| `to` | date string | No | valid ISO date string |

Frontend note:

- `from` aur `to` ko ISO UTC format me bhejna best hai
- agar dono empty hain to backend full available data range use karega

## Frontend Implementation Notes

### Form validation reuse

Frontend me reusable constants bana lo:

- `OBJECT_ID_REGEX`
- `MEMBER_CODE_REGEX`
- `SLUG_REGEX`
- `ISBN_REGEX`
- `PASSWORD_REGEX`
- enum maps for:
  - member status
  - membership type
  - category status
  - book status
  - transaction status
  - reservation status
  - fine status
  - notification type/channel/status

### Best practice

- submit se pehle trim karo
- email lowercase karo
- enums ko dropdown se bind karo
- `page` aur `limit` ko number me cast karo
- ObjectId params ke liye request bhejne se pehle regex check kar lo
- dates ke liye ISO string bhejo

### Recommended next backend improvement

Notification aur Report routes ke liye bhi Zod-based route validation add karna recommended hai, taaki FE contract aur backend contract 100% sync rahe.
