import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Book, LibrarianLoan, Loan, MemberLoan, MockUser } from '../models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api';

  getUsers(): Observable<MockUser[]> {
    return this.http.get<MockUser[]>(`${this.apiUrl}/users`);
  }

  getBooks(search = ''): Observable<Book[]> {
    const params = new HttpParams().set('search', search);
    return this.http.get<Book[]>(`${this.apiUrl}/books`, { params });
  }

  borrowBook(bookId: string): Observable<Loan> {
    return this.http.post<Loan>(`${this.apiUrl}/loans`, { bookId });
  }

  getMyLoans(): Observable<MemberLoan[]> {
    return this.http.get<MemberLoan[]>(`${this.apiUrl}/loans/mine`);
  }

  returnLoan(loanId: string): Observable<Loan> {
    return this.http.post<Loan>(`${this.apiUrl}/loans/${encodeURIComponent(loanId)}/return`, {});
  }

  getAllLoans(): Observable<LibrarianLoan[]> {
    return this.http.get<LibrarianLoan[]>(`${this.apiUrl}/loans`);
  }
}
