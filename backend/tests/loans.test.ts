import type Database from 'better-sqlite3';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { openDatabase } from '../src/db/database';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('loan API', () => {
  let database: Database.Database;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    database = openDatabase(':memory:');
    app = createApp(database);

    const insertUser = database.prepare(
      'INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)',
    );
    insertUser.run('member-1', 'Avery Quinn', 'avery@example.com', 'member');
    insertUser.run('member-2', 'Riley Brooks', 'riley@example.com', 'member');
    insertUser.run('librarian-1', 'Morgan Reed', 'morgan@example.com', 'librarian');

    const insertBook = database.prepare(
      'INSERT INTO books (id, title, author, isbn, total_copies) VALUES (?, ?, ?, ?, ?)',
    );
    insertBook.run('book-1', 'The Lantern Keeper', 'Mira Ellison', '9780000000001', 1);
    insertBook.run('book-2', 'Small Worlds', 'Jonah Vale', '9780000000002', 1);
    insertBook.run('book-3', 'Riverglass', 'Theo Marlow', '9780000000003', 1);
    insertBook.run('book-4', 'The Paper Orchard', 'Nina Sol', '9780000000004', 1);
    insertBook.run('book-5', 'Borrowed Stars', 'Amara Finch', '9780000000005', 1);
  });

  afterEach(() => {
    database.close();
  });

  function insertLoan(
    id: string,
    bookId: string,
    userId: string,
    dueDate: string,
    returnedAt: string | null = null,
  ): void {
    const borrowedAt = new Date(Date.parse(dueDate) - 14 * DAY_MS).toISOString();
    database
      .prepare(
        `INSERT INTO loans (id, book_id, user_id, borrowed_at, due_date, returned_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(id, bookId, userId, borrowedAt, dueDate, returnedAt);
  }

  it('sets every new loan due exactly 14 days after borrowing', async () => {
    const response = await request(app)
      .post('/api/loans')
      .set('X-User-Id', 'member-1')
      .send({ bookId: 'book-1' });

    expect(response.status).toBe(201);
    expect(Date.parse(response.body.dueDate) - Date.parse(response.body.borrowedAt)).toBe(
      14 * DAY_MS,
    );
  });

  it('rejects a member borrowing a fourth active book', async () => {
    const dueDate = new Date(Date.now() + 10 * DAY_MS).toISOString();
    insertLoan('loan-1', 'book-1', 'member-1', dueDate);
    insertLoan('loan-2', 'book-2', 'member-1', dueDate);
    insertLoan('loan-3', 'book-3', 'member-1', dueDate);

    const response = await request(app)
      .post('/api/loans')
      .set('X-User-Id', 'member-1')
      .send({ bookId: 'book-4' });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'LOAN_LIMIT_REACHED',
      message: 'You already have 3 active loans',
    });
  });

  it('computes overdue status and overdue days for active loans', async () => {
    const dueDate = new Date(Date.now() - 60_000).toISOString();
    insertLoan('loan-overdue', 'book-1', 'member-1', dueDate);

    const response = await request(app)
      .get('/api/loans/mine')
      .set('X-User-Id', 'member-1');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].isOverdue).toBe(true);
    expect(response.body[0].overdueDays).toBe(1);
  });

  it('enforces member and librarian endpoint roles', async () => {
    const memberAccessingAllLoans = await request(app)
      .get('/api/loans')
      .set('X-User-Id', 'member-1');
    const librarianBorrowing = await request(app)
      .post('/api/loans')
      .set('X-User-Id', 'librarian-1')
      .send({ bookId: 'book-1' });

    expect(memberAccessingAllLoans.status).toBe(403);
    expect(memberAccessingAllLoans.body.error.code).toBe('FORBIDDEN');
    expect(librarianBorrowing.status).toBe(403);
    expect(librarianBorrowing.body.error.code).toBe('FORBIDDEN');
  });

  it('allows members to return only their own active loan and rejects repeat returns', async () => {
    const dueDate = new Date(Date.now() + 10 * DAY_MS).toISOString();
    insertLoan('loan-member-1', 'book-1', 'member-1', dueDate);
    insertLoan('loan-member-2', 'book-2', 'member-2', dueDate);

    const otherMemberReturn = await request(app)
      .post('/api/loans/loan-member-2/return')
      .set('X-User-Id', 'member-1');
    const ownReturn = await request(app)
      .post('/api/loans/loan-member-1/return')
      .set('X-User-Id', 'member-1');
    const repeatedReturn = await request(app)
      .post('/api/loans/loan-member-1/return')
      .set('X-User-Id', 'member-1');

    expect(otherMemberReturn.status).toBe(403);
    expect(ownReturn.status).toBe(200);
    expect(ownReturn.body.returnedAt).toEqual(expect.any(String));
    expect(repeatedReturn.status).toBe(409);
    expect(repeatedReturn.body.error.code).toBe('LOAN_ALREADY_RETURNED');
  });

  it('allows a librarian to return any member loan', async () => {
    const dueDate = new Date(Date.now() + 10 * DAY_MS).toISOString();
    insertLoan('loan-member-1', 'book-1', 'member-1', dueDate);

    const response = await request(app)
      .post('/api/loans/loan-member-1/return')
      .set('X-User-Id', 'librarian-1');

    expect(response.status).toBe(200);
    expect(response.body.returnedAt).toEqual(expect.any(String));
  });

  it('allows only one concurrent borrower to claim the last copy', async () => {
    const [first, second] = await Promise.all([
      request(app)
        .post('/api/loans')
        .set('X-User-Id', 'member-1')
        .send({ bookId: 'book-1' }),
      request(app)
        .post('/api/loans')
        .set('X-User-Id', 'member-2')
        .send({ bookId: 'book-1' }),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const conflict = first.status === 409 ? first : second;
    expect(conflict.body.error).toEqual({
      code: 'BOOK_UNAVAILABLE',
      message: 'This book is no longer available',
    });
    expect(
      database.prepare(
        'SELECT COUNT(*) AS count FROM loans WHERE book_id = ? AND returned_at IS NULL',
      ).get('book-1'),
    ).toEqual({ count: 1 });
  });
});
