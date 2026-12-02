import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import type { MemberLoan } from '../models';
import { ApiService } from '../services/api.service';
import { NotificationService } from '../services/notification.service';
import { UserStore } from '../services/user-store.service';

@Component({
  selector: 'app-my-loans-page',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './my-loans.page.html',
  styleUrl: './my-loans.page.css',
})
export class MyLoansPage {
  private readonly api = inject(ApiService);
  private readonly notifications = inject(NotificationService);
  private readonly userStore = inject(UserStore);

  readonly loans = signal<MemberLoan[]>([]);
  readonly loading = signal(false);
  readonly returningLoanId = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.userStore.selectedUser()?.role === 'member') {
        this.loadLoans();
      }
    });
  }

  returnLoan(loan: MemberLoan): void {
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
    this.api.getMyLoans().subscribe({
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
