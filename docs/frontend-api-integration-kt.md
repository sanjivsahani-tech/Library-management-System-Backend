# Frontend API Integration KT

Yeh document frontend developer ke liye full KT hai, taki wo samajh sake:

- kaun si API kis purpose ke liye hai
- kaun si API kis dusri API/data par depend karti hai
- integration kis order me karni chahiye
- testing ka happy path kya hai
- common failure cases kya hain

Related docs:

- validation reference: [`docs/frontend-api-validation-reference.md`](./frontend-api-validation-reference.md)
- Postman collection: [`docs/postman/library-management.postman_collection.json`](./postman/library-management.postman_collection.json)

## 1. System Overview

Current backend ek modular monolith hai, jisme domain-wise mini-services hain:

- Auth Service
- Member Service
- Catalog Service
- Circulation Service
- Reservation Service
- Fine Service
- Notification Service
- Report Service

## 2. Global API Rules

Base URL:

- `/api/v1`

Auth:

- almost sab functional APIs protected hain
- current system me login `ADMIN` ya `LIBRARIAN` role ke liye hai
- normal `MEMBER` login flow backend me abhi enabled nahi hai

Common response shape:

```json
{
  "success": true,
  "message": "Operation successful.",
  "data": {}
}
```

Validation/error shape:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": {}
  },
  "meta": {
    "requestId": "..."
  }
}
```

## 3. Service Dependency Map

Yeh sabse important part hai for frontend integration.

### Auth Service

Dependency:

- independent

Used by:

- Member
- Catalog
- Circulation
- Reservation
- Fine
- Notification
- Report

Meaning:

- pehle login karna padega
- uske baad token se बाकी protected APIs call hongi

### Member Service

Dependency:

- Auth token required

Used by:

- Circulation
- Reservation
- Fine
- Notification
- Report

Meaning:

- borrowing, reservation, fine, reporting sab member data par based hai

### Catalog Service

Dependency:

- Auth token required
- Books ke liye categories optional but practically useful

Used by:

- Circulation
- Reservation
- Report

Meaning:

- book issue/return/reservation ke liye book record pehle exist karna chahiye

### Circulation Service

Dependency:

- valid active member
- valid active book
- `availableCopies > 0`

Used by:

- Fine Service
- Report Service

Meaning:

- transaction create hue bina fine create nahi ho sakta

### Reservation Service

Dependency:

- valid active member
- valid active book
- current policy: reservation tabhi allowed hai jab `availableCopies = 0`

Meaning:

- reservation directly catalog inventory status par depend karta hai

### Fine Service

Dependency:

- valid transaction
- transaction overdue ya late-return case hona chahiye
- one transaction -> one fine record

Meaning:

- fine independent nahi hai
- always circulation transaction ke baad hi aayega

### Notification Service

Dependency:

- current implementation me manual record creation possible hai
- future me event-based trigger ke liye ready hai

Meaning:

- frontend isko abhi manual/admin use-case ke liye use kare
- auto email/SMS workflow abhi implemented nahi hai

### Report Service

Dependency:

- Books
- Members
- Transactions
- Fines

Meaning:

- reports read-only endpoints hain
- data dusri services se aggregate hota hai

## 4. High-Level Integration Order

Frontend team ko recommended order:

1. Auth integrate karo
2. Member list/create/update screens integrate karo
3. Category + Book management integrate karo
4. Circulation flow integrate karo
5. Reservation flow integrate karo
6. Fine flow integrate karo
7. Notification admin screens integrate karo
8. Dashboard/report pages integrate karo

Reason:

- yeh order actual business dependencies ke according hai

## 5. Full Business Flow

## Flow A: Basic Setup Flow

1. `POST /auth/login`
2. token save karo
3. `POST /catalog/categories`
4. `POST /catalog/books`
5. `POST /members`

Is point ke baad system usable ho jata hai.

## Flow B: Issue Book Flow

1. `GET /members` ya `GET /members/:memberId`
2. `GET /catalog/books` ya `GET /catalog/books/:bookId`
3. `POST /circulation/transactions`

Backend internally kya karta hai:

- member active check
- book active check
- `availableCopies > 0` check
- transaction create
- `availableCopies` decrease

Frontend dependency:

- `memberId` and `bookId` dono valid hone chahiye

## Flow C: Renew Book Flow

1. `GET /circulation/transactions/:transactionId`
2. `POST /circulation/transactions/:transactionId/renew`

Renew allowed only when:

- transaction returned na ho
- transaction overdue na ho
- max renewals cross na hue ho

## Flow D: Return Book Flow

1. `GET /circulation/transactions/:transactionId`
2. `POST /circulation/transactions/:transactionId/return`

Backend internally:

- transaction status validate
- late return check
- if late then `fineTriggerStatus` -> `PENDING`
- `availableCopies` increment

Important:

- return karne ke baad same transaction par renew possible nahi hai

## Flow E: Reservation Flow

1. `GET /catalog/books/:bookId`
2. frontend check kare ki book unavailable hai
3. `POST /reservations`

Backend internally:

- member active check
- book active check
- if `availableCopies > 0`, reservation reject
- duplicate active reservation reject
- next queue position assign

Cancel flow:

1. `GET /reservations/:reservationId`
2. `POST /reservations/:reservationId/cancel`

Backend internally:

- only `WAITING` reservation cancel ho sakti hai
- queue positions re-balance hote hain

## Flow F: Fine Flow

1. transaction overdue ya late-return hona chahiye
2. `POST /fines/transactions/:transactionId/calculate`
3. `POST /fines/transactions/:transactionId`
4. `GET /fines/:fineId`
5. `PATCH /fines/:fineId/pay`

Backend internally:

- overdue days calculate karta hai
- one transaction par only one fine allow karta hai
- payment ke baad status:
  - partial payment -> `PARTIALLY_PAID`
  - full payment -> `PAID`

## Flow G: Notification Flow

1. `POST /notifications`
2. `GET /notifications`
3. `GET /notifications/:notificationId`

Current reality:

- yeh abhi notification record management hai
- actual email/SMS send pipeline future-ready hai, live delivery workflow abhi complete nahi hai

## Flow H: Report Flow

1. `GET /reports/dashboard`
2. `GET /reports/summary`
3. `GET /reports/summary/circulation`
4. `GET /reports/summary/fines`

Reports read-only hain.

## 6. Endpoint Dependency Table

| API | Direct dependency |
|---|---|
| `POST /auth/login` | seeded/admin staff user |
| `GET /auth/me` | valid JWT |
| `POST /members` | valid JWT |
| `POST /catalog/categories` | valid JWT |
| `POST /catalog/books` | valid JWT, optional valid `categoryIds` |
| `POST /circulation/transactions` | valid JWT, active member, active book, available copies |
| `POST /circulation/transactions/:id/renew` | active existing transaction, not overdue, not returned |
| `POST /circulation/transactions/:id/return` | existing active transaction |
| `POST /reservations` | valid JWT, active member, active book, currently unavailable book |
| `POST /reservations/:id/cancel` | existing reservation in `WAITING` status |
| `POST /fines/transactions/:id/calculate` | existing transaction |
| `POST /fines/transactions/:id` | overdue-applicable transaction, no existing fine |
| `PATCH /fines/:fineId/pay` | existing unpaid/partially paid fine |
| `POST /notifications` | valid JWT, at least one recipient field |
| `GET /reports/*` | existing books/members/transactions/fines data |

## 7. State Transitions Jo Frontend Ko Samajhne Chahiye

### Book inventory

- issue book -> `availableCopies - 1`
- return book -> `availableCopies + 1`
- reservation create -> copies change nahi hoti, queue banti hai

### Transaction status

Possible statuses:

- `ISSUED`
- `OVERDUE`
- `RETURNED`

Transitions:

- issue -> `ISSUED`
- due date cross -> `OVERDUE`
- return -> `RETURNED`

### Reservation status

Possible statuses:

- `WAITING`
- `CANCELLED`
- `FULFILLED`
- `EXPIRED`

Current implemented frontend-relevant transitions:

- create -> `WAITING`
- cancel -> `CANCELLED`

### Fine status

Possible statuses:

- `UNPAID`
- `PARTIALLY_PAID`
- `PAID`

Transitions:

- fine create -> `UNPAID`
- partial payment -> `PARTIALLY_PAID`
- full payment -> `PAID`

## 8. Recommended Frontend Testing Sequence

Yeh best testing order hai.

### Phase 1: Auth

1. seed admin user
2. login
3. token save
4. `GET /auth/me`

### Phase 2: Master Data

1. create category
2. create book
3. create member
4. list books/members
5. get by id
6. update records

### Phase 3: Circulation

1. issue book
2. get transaction
3. renew transaction
4. return transaction
5. verify updated book availability

### Phase 4: Reservation

1. issue all copies of a book or use an unavailable book
2. create reservation
3. list reservations
4. cancel reservation

### Phase 5: Fine

1. create overdue transaction scenario
2. calculate fine
3. create fine
4. pay fine partially
5. pay fine fully

### Phase 6: Notifications and Reports

1. create notification record
2. list notifications
3. open report dashboard
4. compare reports with actual data

## 9. Suggested FE Screen-wise Mapping

### Login page

Use:

- `POST /auth/login`

### Header / profile widget

Use:

- `GET /auth/me`

### Member management page

Use:

- `GET /members`
- `POST /members`
- `GET /members/:memberId`
- `PATCH /members/:memberId`
- `PATCH /members/:memberId/status`

### Category management page

Use:

- `GET /catalog/categories`
- `POST /catalog/categories`
- `PATCH /catalog/categories/:categoryId`

### Book management page

Use:

- `GET /catalog/books`
- `GET /catalog/books/:bookId`
- `POST /catalog/books`
- `PATCH /catalog/books/:bookId`
- `DELETE /catalog/books/:bookId`

### Issue/return page

Use:

- `GET /circulation/transactions`
- `POST /circulation/transactions`
- `POST /circulation/transactions/:transactionId/renew`
- `POST /circulation/transactions/:transactionId/return`

### Reservation page

Use:

- `GET /reservations`
- `POST /reservations`
- `GET /reservations/:reservationId`
- `POST /reservations/:reservationId/cancel`

### Fine management page

Use:

- `GET /fines`
- `GET /fines/members/:memberId`
- `POST /fines/transactions/:transactionId/calculate`
- `POST /fines/transactions/:transactionId`
- `GET /fines/:fineId`
- `PATCH /fines/:fineId/pay`

### Notification admin page

Use:

- `GET /notifications`
- `POST /notifications`
- `GET /notifications/:notificationId`

### Dashboard page

Use:

- `GET /reports/dashboard`
- `GET /reports/summary`
- `GET /reports/summary/circulation`
- `GET /reports/summary/fines`

## 10. Common Mistakes Jo FE Team Avoid Kare

### 1. Login as member

Current backend me staff login only hai:

- `ADMIN`
- `LIBRARIAN`

### 2. Reservation available book par create karna

Current policy:

- reservation only when book unavailable

### 3. Fine directly create karna without overdue context

Fine tabhi banegi jab transaction overdue-applicable ho.

### 4. Renew returned or overdue transaction

Allowed nahi hai.

### 5. Book delete karna while copies issued hain

Delete tabhi possible hai jab:

- `totalCopies === availableCopies`

### 6. CategoryIds frontend se bhejna bina valid category create kiye

Book creation fail ho jayegi.

### 7. Notification route ko automatic delivery system samajhna

Current implementation:

- record creation/listing ready hai
- full delivery pipeline future phase me aayega

## 11. Best Practical FE Strategy

Frontend me collection variables/state maintain karo:

- `accessToken`
- `memberId`
- `categoryId`
- `bookId`
- `transactionId`
- `reservationId`
- `fineId`
- `notificationId`

Recommended:

- Postman flow ke same order me FE integration karo
- create ke turant baad returned `id` store karo
- forms me client-side validation already apply karo
- API call fail hone par `error.code` bhi handle karo, sirf message nahi

## 12. Current Implementation Gaps Jo FE Ko Pata Hone Chahiye

### Notification

- route-level Zod validation abhi missing hai
- contract service layer se infer hota hai

### Report

- route-level Zod validation abhi missing hai
- `from` and `to` query directly date me convert ho rahi hai

### Member self-service

- abhi member-facing auth/integration implemented nahi hai
- almost all functional routes staff-driven hain

## 13. KT Summary

Agar frontend dev ko fastest working integration karni hai, to yeh order follow karo:

1. login
2. categories
3. books
4. members
5. issue book
6. renew/return
7. reservation
8. fine
9. notifications
10. reports

Is order me kaam karoge to dependency issues minimum rahenge aur testing smooth hogi.
