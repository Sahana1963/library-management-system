import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { Book } from '../models';
import { ApiService } from '../services/api.service';
import { NotificationService } from '../services/notification.service';
import { UserStore } from '../services/user-store.service';

@Component({
  selector: 'app-books-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './books.page.html',
  styleUrl: './books.page.css',
})
export class BooksPage {
  private readonly api = inject(ApiService);
  private readonly notifications = inject(NotificationService);
  private readonly userStore = inject(UserStore);

  readonly books = signal<Book[]>([]);
  readonly loading = signal(false);
  readonly borrowingBookId = signal<string | null>(null);
  searchText = '';

  constructor() {
    effect(() => {
      if (this.userStore.selectedUser()?.role === 'member') {
        this.loadBooks();
      }
    });
  }

  searchBooks(): void {
    this.loadBooks();
  }

  borrow(book: Book): void {
    if (book.availableCopies < 1 || this.borrowingBookId()) {
      return;
    }

    this.borrowingBookId.set(book.id);
    this.api.borrowBook(book.id).subscribe({
      next: () => {
        this.borrowingBookId.set(null);
        this.loadBooks();
      },
      error: (error: unknown) => {
        this.borrowingBookId.set(null);
        this.notifications.showError(error);
      },
    });
  }

  private loadBooks(): void {
    this.loading.set(true);
    this.api.getBooks(this.searchText).subscribe({
      next: (books) => {
        this.books.set(books);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.notifications.showError(error);
      },
    });
  }
}
