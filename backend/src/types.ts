export type UserRole = 'member' | 'librarian';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface BookListItem {
  id: string;
  title: string;
  author: string;
  isbn: string;
  totalCopies: number;
  availableCopies: number;
}

export interface LoanRecord {
  id: string;
  bookId: string;
  userId: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
}

export interface ActiveLoan extends LoanRecord {
  isOverdue: boolean;
  overdueDays: number;
}

export interface MemberLoan extends ActiveLoan {
  bookTitle: string;
  author: string;
}

export interface LibrarianLoan extends ActiveLoan {
  bookTitle: string;
  memberName: string;
  memberEmail: string;
}
