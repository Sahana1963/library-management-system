export type UserRole = 'member' | 'librarian';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  totalCopies: number;
  availableCopies: number;
}

export interface Loan {
  id: string;
  bookId: string;
  userId: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  isOverdue: boolean;
  overdueDays: number;
}

export interface MemberLoan extends Loan {
  bookTitle: string;
  author: string;
}

export interface LibrarianLoan extends Loan {
  bookTitle: string;
  memberName: string;
  memberEmail: string;
}
