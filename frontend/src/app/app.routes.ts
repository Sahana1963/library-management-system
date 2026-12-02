import { Routes } from '@angular/router';
import { BooksPage } from './pages/books.page';
import { LibrarianLoansPage } from './pages/librarian-loans.page';
import { MyLoansPage } from './pages/my-loans.page';
import { librarianGuard, memberGuard } from './guards/role.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'books' },
  { path: 'books', component: BooksPage, canActivate: [memberGuard] },
  { path: 'my-loans', component: MyLoansPage, canActivate: [memberGuard] },
  { path: 'loans', component: LibrarianLoansPage, canActivate: [librarianGuard] },
  { path: '**', redirectTo: 'books' },
];
