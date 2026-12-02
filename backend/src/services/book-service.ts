import type Database from 'better-sqlite3';
import type { BookListItem } from '../types';

export function listBooks(database: Database.Database, search: string): BookListItem[] {
  const searchTerm = `%${search.trim()}%`;
  return database
    .prepare(
      `SELECT
         books.id,
         books.title,
         books.author,
         books.isbn,
         books.total_copies AS totalCopies,
         books.total_copies - (
           SELECT COUNT(*)
           FROM loans
           WHERE loans.book_id = books.id AND loans.returned_at IS NULL
         ) AS availableCopies
       FROM books
       WHERE books.title LIKE ? COLLATE NOCASE OR books.author LIKE ? COLLATE NOCASE
       ORDER BY books.title COLLATE NOCASE`,
    )
    .all(searchTerm, searchTerm) as BookListItem[];
}
