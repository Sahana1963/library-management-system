# Neighbourhood Library Management System

A small library catalogue and loan tracker built with Angular, Express, TypeScript, and SQLite. The app uses mock users only; it does not implement real authentication.

## Requirements

- Node.js 22.12 or newer
- npm

## Install and run

Run these commands from the project root. If npm reports a dependency-resolution error during installation, use the `--legacy-peer-deps` option shown below.

### 1. Install backend dependencies and seed the database

```powershell
cd backend
npm install --legacy-peer-deps
npm run seed
```

The seed command creates `backend/data/library.sqlite`. It resets and reseeds the database each time it runs.

### 2. Start the backend

In the `backend` directory:

```powershell
npm run dev
```

The API listens on `http://localhost:3001` by default. Set the `PORT` environment variable to use another port.

### 3. Install and start the frontend

In a second terminal, from the project root:

```powershell
cd frontend
npm install --legacy-peer-deps
npm start
```

Open the URL printed by Angular (usually `http://localhost:4200`). The Angular development server proxies `/api` requests to the backend on port 3001. Use the header dropdown to switch mock users; the selection is remembered in browser local storage.

## Mock users

| Name | Email | Role |
| --- | --- | --- |
| Morgan Reed | morgan.reed@example.com | Librarian |
| Avery Quinn | avery.quinn@example.com | Member |
| Riley Brooks | riley.brooks@example.com | Member |
| Casey Lane | casey.lane@example.com | Member |

These are invented demo identities. The browser sends the selected user's ID in the `X-User-Id` header. The backend resolves the user and enforces their role for protected endpoints.

## Data model

- `users(id, name, email, role)` stores mock members and librarians.
- `books(id, title, author, isbn, total_copies)` stores catalogue items.
- `loans(id, book_id, user_id, borrowed_at, due_date, returned_at)` stores borrowing history. An active loan has `returned_at IS NULL`.
- `loans.user_id` and `loans.book_id` are indexed; foreign keys are enabled.
- Available copies are calculated as `total_copies` minus the count of active loans for that book. Availability is not stored separately.

The seed creates 10 books with a mix of single and multiple copies, three active example loans (including an overdue loan), and two active loans for Avery Quinn.

## API summary

Protected endpoints require a valid `X-User-Id` header. Error responses use `{ "error": { "code": "...", "message": "..." } }`.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /api/users` | Public | List mock users for the dropdown |
| `GET /api/books?search=` | Member | Search book title or author; includes `availableCopies` |
| `POST /api/loans` | Member | Borrow a book for the selected member; body: `{ "bookId": "..." }` |
| `GET /api/loans/mine` | Member | List the member's active loans |
| `POST /api/loans/:id/return` | Member or librarian | Return the member's own loan, or any loan as a librarian |
| `GET /api/loans` | Librarian | List all active loans with member and book details |

Loan responses include `isOverdue`; active-loan responses also include `overdueDays`. The backend returns `409` for conflicts such as reaching the borrowing limit, borrowing a duplicate active loan, or attempting to borrow a book with no available copies.

## Tests and builds

Backend integration tests use Vitest and Supertest:

```powershell
cd backend
npm test
npm run build
```

The tests cover the 14-day loan period, borrowing limit, overdue calculation, role enforcement, return permissions, and two concurrent attempts to borrow a single-copy book.

Frontend component tests and production build:

```powershell
cd frontend
npm test -- --watch=false
npm run build
```

## Design decisions

- Business rules live in backend services; the frontend role guards only control navigation and do not replace backend authorization.
- Borrowing uses a single SQLite `BEGIN IMMEDIATE` transaction. The transaction acquires the write reservation before checking current availability, then inserts the loan before commit. Concurrent requests therefore cannot both pass a stale availability check: after one borrow commits, the other observes no available copies and receives `409` with `"This book is no longer available"`.
- SQLite uses a 5-second busy timeout and write-ahead logging. The loan is due exactly 14 days after its `borrowed_at` timestamp.
- The mock-user dropdown is for local demonstration only and is not a substitute for production authentication.

## AI usage note (fill in)

- **Tools used:** [Fill in]
- **What I used them for:** [Fill in]
- **One suggestion I changed or rejected, and why:** [Fill in]
