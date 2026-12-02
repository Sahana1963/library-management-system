import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NotificationService } from './services/notification.service';
import { UserStore } from './services/user-store.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  readonly userStore = inject(UserStore);
  readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.userStore.loadUsers().then((users) => {
      if (users.length === 0) {
        this.notifications.showMessage('No mock users found. Run the backend seed script.');
      }
    }).catch((error: unknown) => {
      this.notifications.showError(error);
    });
  }

  selectUser(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }
    const user = this.userStore.selectUser(target.value);
    if (user) {
      void this.router.navigateByUrl(this.userStore.homeRoute());
    }
  }
}
