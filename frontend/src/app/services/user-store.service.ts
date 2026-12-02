import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { MockUser } from '../models';
import { ApiService } from './api.service';

const USER_STORAGE_KEY = 'library.mockUserId';

@Injectable({ providedIn: 'root' })
export class UserStore {
  private readonly api = inject(ApiService);
  private loadingUsers?: Promise<MockUser[]>;

  readonly users = signal<MockUser[]>([]);
  readonly selectedUser = signal<MockUser | null>(null);

  loadUsers(): Promise<MockUser[]> {
    if (this.users().length > 0) {
      return Promise.resolve(this.users());
    }

    if (!this.loadingUsers) {
      this.loadingUsers = firstValueFrom(this.api.getUsers())
        .then((users) => {
          this.users.set(users);
          const storedId = this.readStoredUserId();
          const selected =
            users.find((user) => user.id === storedId) ??
            users.find((user) => user.role === 'member') ??
            users[0] ??
            null;
          if (selected) {
            this.setSelectedUser(selected);
          }
          return users;
        })
        .catch((error: unknown) => {
          this.loadingUsers = undefined;
          throw error;
        });
    }

    return this.loadingUsers;
  }

  selectUser(userId: string): MockUser | null {
    const selected = this.users().find((user) => user.id === userId) ?? null;
    if (selected) {
      this.setSelectedUser(selected);
    }
    return selected;
  }

  homeRoute(): string {
    return this.selectedUser()?.role === 'librarian' ? '/loans' : '/books';
  }

  private setSelectedUser(user: MockUser): void {
    this.selectedUser.set(user);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(USER_STORAGE_KEY, user.id);
    }
  }

  private readStoredUserId(): string | null {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(USER_STORAGE_KEY);
  }
}
