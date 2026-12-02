import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import type { LibrarianLoan } from '../models';
import { ApiService } from '../services/api.service';
import { NotificationService } from '../services/notification.service';
import { UserStore } from '../services/user-store.service';

@Component({
  selector: 'app-librarian-loans-page',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './librarian-loans.page.html',
  styleUrl: './librarian-loans.page.css',
})
export class LibrarianLoansPage {
  private readonly api = inject(ApiService);
  private readonly notifications = inject(NotificationService);
  private readonly userStore = inject(UserStore);

  readonly loans = signal<LibrarianLoan[]>([]);
  readonly loading = signal(false);
  readonly returningLoanId = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.userStore.selectedUser()?.role === 'librarian') {
        this.loadLoans();
      }
    });
  }

  returnLoan(loan: LibrarianLoan): void {
    if (this.returningLoanId()) {
      return;
    }

    this.returningLoanId.set(loan.id);
    this.api.returnLoan(loan.id).subscribe({
      next: () => {
        this.returningLoanId.set(null);
        this.loadLoans();
      },
      error: (error: unknown) => {
        this.returningLoanId.set(null);
        this.notifications.showError(error);
      },
    });
  }

  private loadLoans(): void {
    this.loading.set(true);
    this.api.getAllLoans().subscribe({
      next: (loans) => {
        this.loans.set(loans);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.notifications.showError(error);
      },
    });
  }
}
