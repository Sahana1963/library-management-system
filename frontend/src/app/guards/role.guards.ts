import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models';
import { UserStore } from '../services/user-store.service';

function roleGuard(requiredRole: UserRole): CanActivateFn {
  return () => {
    const userStore = inject(UserStore);
    const router = inject(Router);

    return userStore.loadUsers().then(() => {
      const user = userStore.selectedUser();
      if (!user) {
        return false;
      }
      return user.role === requiredRole ? true : router.parseUrl(userStore.homeRoute());
    });
  };
}

export const memberGuard = roleGuard('member');
export const librarianGuard = roleGuard('librarian');
