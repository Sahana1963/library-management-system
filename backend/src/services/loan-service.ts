import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import { ApiError } from '../errors/api-error';
import type { ActiveLoan, LibrarianLoan, LoanRecord, MemberLoan } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
const LOAN_PERIOD_MS = 14 * DAY_MS;
const MAX_ACTIVE_LOANS = 3;

interface DatabaseLoan {
  id: string;
  bookId: string;
  userId: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
}

interface DatabaseMemberLoan extends DatabaseLoan {
  bookTitle: string;
  author: string;
}

interface DatabaseLibrarianLoan extends DatabaseLoan {
  bookTitle: string;
  memberName: string;
  memberEmail: string;
}

function withOverdue<T extends LoanRecord>(loan: T, now: Date): T & ActiveLoan {
  const overdueByMs = now.getTime() - new Date(loan.dueDate).getTime();
  const isOverdue = loan.returnedAt === null && overdueByMs > 0;
  return {
    ...loan,
    isOverdue,
    overdueDays: isOverdue ? Math.ceil(overdueByMs / DAY_MS) : 0,
  };
}

export function borrowBook(
  database: Database.Database,
  userId: string,
  bookId: string,
  now = new Date(),
): LoanRecord {
  const borrowedAt = now.toISOString();
  const dueDate = new Date(now.getTime() + LOAN_PERIOD_MS).toISOString();
  const loan: LoanRecord = {
    id: randomUUID(),
    bookId,
    userId,
    borrowedAt,
    dueDate,
    returnedAt: null,
  };

  const borrowTransaction = database.transaction(() => {
    const book = database
      .prepare(
        `SELECT
           books.total_copies AS totalCopies,
           books.total_copies - (
             SELECT COUNT(*)
             FROM loans
             WHERE loans.book_id = books.id AND loans.returned_at IS NULL
           ) AS availableCopies
         FROM books
         WHERE books.id = ?`,
      )
      .get(bookId) as { totalCopies: number; availableCopies: number } | undefined;

    if (!book) {
      throw new ApiError(404, 'BOOK_NOT_FOUND', 'Book not found');
    }

    const activeLoanCount = database
      .prepare('SELECT COUNT(*) AS count FROM loans WHERE user_id = ? AND returned_at IS NULL')
      .get(userId) as { count: number };
    if (activeLoanCount.count >= MAX_ACTIVE_LOANS) {
      throw new ApiError(409, 'LOAN_LIMIT_REACHED', 'You already have 3 active loans');
    }

    const existingLoan = database
      .prepare('SELECT 1 FROM loans WHERE user_id = ? AND book_id = ? AND returned_at IS NULL')
      .get(userId, bookId);
    if (existingLoan) {
      throw new ApiError(409, 'BOOK_ALREADY_BORROWED', 'You already have an active loan for this book');
    }

    if (book.availableCopies <= 0) {
      throw new ApiError(409, 'BOOK_UNAVAILABLE', 'This book is no longer available');
    }

    database
      .prepare(
        `INSERT INTO loans (id, book_id, user_id, borrowed_at, due_date, returned_at)
         VALUES (@id, @bookId, @userId, @borrowedAt, @dueDate, NULL)`,
      )
      .run(loan);
  });

  borrowTransaction.immediate();
  return loan;
}

export function listMyActiveLoans(
  database: Database.Database,
  userId: string,
  now = new Date(),
): MemberLoan[] {
  const rows = database
    .prepare(
      `SELECT
         loans.id,
         loans.book_id AS bookId,
         loans.user_id AS userId,
         loans.borrowed_at AS borrowedAt,
         loans.due_date AS dueDate,
         loans.returned_at AS returnedAt,
         books.title AS bookTitle,
         books.author AS author
       FROM loans
       INNER JOIN books ON books.id = loans.book_id
       WHERE loans.user_id = ? AND loans.returned_at IS NULL
       ORDER BY loans.due_date`,
    )
    .all(userId) as DatabaseMemberLoan[];

  return rows.map((row) => withOverdue(row, now));
}

export function listAllActiveLoans(
  database: Database.Database,
  now = new Date(),
): LibrarianLoan[] {
  const rows = database
    .prepare(
      `SELECT
         loans.id,
         loans.book_id AS bookId,
         loans.user_id AS userId,
         loans.borrowed_at AS borrowedAt,
         loans.due_date AS dueDate,
         loans.returned_at AS returnedAt,
         books.title AS bookTitle,
         users.name AS memberName,
         users.email AS memberEmail
       FROM loans
       INNER JOIN books ON books.id = loans.book_id
       INNER JOIN users ON users.id = loans.user_id
       WHERE loans.returned_at IS NULL
       ORDER BY loans.due_date`,
    )
    .all() as DatabaseLibrarianLoan[];

  return rows.map((row) => withOverdue(row, now));
}

export function returnLoan(
  database: Database.Database,
  loanId: string,
  actingUserId: string,
  isLibrarian: boolean,
  now = new Date(),
): LoanRecord {
  const returnTransaction = database.transaction(() => {
    const loan = database
      .prepare(
        `SELECT
           id,
           book_id AS bookId,
           user_id AS userId,
           borrowed_at AS borrowedAt,
           due_date AS dueDate,
           returned_at AS returnedAt
         FROM loans
         WHERE id = ?`,
      )
      .get(loanId) as LoanRecord | undefined;

    if (!loan) {
      throw new ApiError(404, 'LOAN_NOT_FOUND', 'Loan not found');
    }
    if (loan.returnedAt !== null) {
      throw new ApiError(409, 'LOAN_ALREADY_RETURNED', 'This loan has already been returned');
    }
    if (!isLibrarian && loan.userId !== actingUserId) {
      throw new ApiError(403, 'LOAN_NOT_OWNED', 'You can only return your own loans');
    }

    const returnedAt = now.toISOString();
    const result = database
      .prepare('UPDATE loans SET returned_at = ? WHERE id = ? AND returned_at IS NULL')
      .run(returnedAt, loanId);
    if (result.changes !== 1) {
      throw new ApiError(409, 'LOAN_ALREADY_RETURNED', 'This loan has already been returned');
    }

    return { ...loan, returnedAt };
  });

  return returnTransaction.immediate();
}
