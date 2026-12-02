import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { App } from './app';
import { NotificationService } from './services/notification.service';
import { UserStore } from './services/user-store.service';

describe('App', () => {
  const member = {
    id: 'member-1',
    name: 'Avery Quinn',
    email: 'avery@example.com',
    role: 'member' as const,
  };
  const userStoreMock = {
    users: signal([member]),
    selectedUser: signal(member),
    loadUsers: vi.fn().mockResolvedValue([member]),
    selectUser: vi.fn(),
    homeRoute: vi.fn().mockReturnValue('/books'),
  };
  const notificationMock = {
    message: signal<string | null>(null),
    showError: vi.fn(),
    showMessage: vi.fn(),
    clear: vi.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: UserStore, useValue: userStoreMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    }).compileComponents();
  });

  it('renders the library header and the selected member navigation', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand-name')?.textContent).toContain('Neighbourhood Library');
    expect(compiled.querySelector('.main-nav')?.textContent).toContain('My borrowed books');
  });
});
