import { openDatabase } from './database';

const database = openDatabase();
const now = new Date();

function daysAgo(days: number): string {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}

function dueDateFrom(borrowedAt: string): string {
  const date = new Date(borrowedAt);
  date.setUTCDate(date.getUTCDate() + 14);
  return date.toISOString();
}

const users = [
  { id: 'librarian-1', name: 'Morgan Reed', email: 'morgan.reed@example.com', role: 'librarian' },
  { id: 'member-1', name: 'Avery Quinn', email: 'avery.quinn@example.com', role: 'member' },
  { id: 'member-2', name: 'Riley Brooks', email: 'riley.brooks@example.com', role: 'member' },
  { id: 'member-3', name: 'Casey Lane', email: 'casey.lane@example.com', role: 'member' },
];

const books = [
  { id: 'book-1', title: 'The Lantern Keeper', author: 'Mira Ellison', isbn: '9781000000001', totalCopies: 3 },
  { id: 'book-2', title: 'Small Worlds', author: 'Jonah Vale', isbn: '9781000000002', totalCopies: 2 },
  { id: 'book-3', title: 'A Map of Quiet Places', author: 'Elena Hart', isbn: '9781000000003', totalCopies: 1 },
  { id: 'book-4', title: 'Riverglass', author: 'Theo Marlow', isbn: '9781000000004', totalCopies: 4 },
  { id: 'book-5', title: 'The Paper Orchard', author: 'Nina Sol', isbn: '9781000000005', totalCopies: 1 },
  { id: 'book-6', title: 'Winter at Cedar House', author: 'Rowan Bell', isbn: '9781000000006', totalCopies: 2 },
  { id: 'book-7', title: 'Brightwater Almanac', author: 'June Alder', isbn: '9781000000007', totalCopies: 3 },
  { id: 'book-8', title: 'The Last Teashop', author: 'Felix North', isbn: '9781000000008', totalCopies: 1 },
  { id: 'book-9', title: 'Borrowed Stars', author: 'Amara Finch', isbn: '9781000000009', totalCopies: 2 },
  { id: 'book-10', title: 'A Garden of Echoes', author: 'Soren Wren', isbn: '9781000000010', totalCopies: 1 },
];

const loans = [
  { id: 'loan-1', bookId: 'book-1', userId: 'member-1', daysAgo: 3 },
  { id: 'loan-2', bookId: 'book-2', userId: 'member-1', daysAgo: 8 },
  { id: 'loan-3', bookId: 'book-3', userId: 'member-2', daysAgo: 24 },
];

const resetAndSeed = database.transaction(() => {
  database.exec('DELETE FROM loans; DELETE FROM books; DELETE FROM users;');

  const insertUser = database.prepare(
    'INSERT INTO users (id, name, email, role) VALUES (@id, @name, @email, @role)',
  );
  const insertBook = database.prepare(
    `INSERT INTO books (id, title, author, isbn, total_copies)
     VALUES (@id, @title, @author, @isbn, @totalCopies)`,
  );
  const insertLoan = database.prepare(
    `INSERT INTO loans (id, book_id, user_id, borrowed_at, due_date, returned_at)
     VALUES (@id, @bookId, @userId, @borrowedAt, @dueDate, NULL)`,
  );

  for (const user of users) insertUser.run(user);
  for (const book of books) insertBook.run(book);
  for (const loan of loans) {
    const borrowedAt = daysAgo(loan.daysAgo);
    insertLoan.run({
      id: loan.id,
      bookId: loan.bookId,
      userId: loan.userId,
      borrowedAt,
      dueDate: dueDateFrom(borrowedAt),
    });
  }
});

try {
  resetAndSeed();
  console.log(`Seeded ${users.length} users, ${books.length} books, and ${loans.length} active loans.`);
} finally {
  database.close();
}
