import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

interface ApiErrorBody {
  error?: {
    message?: unknown;
  };
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly message = signal<string | null>(null);

  showError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as ApiErrorBody | null;
      const message = body?.error?.message;
      if (typeof message === 'string') {
        this.message.set(message);
        return;
      }
      this.message.set(
        error.status === 0
          ? 'Could not connect to the library API. Check that the backend is running.'
          : `The request failed with status ${error.status}.`,
      );
      return;
    }

    this.message.set('An unexpected error occurred.');
  }

  showMessage(message: string): void {
    this.message.set(message);
  }

  clear(): void {
    this.message.set(null);
  }
}
