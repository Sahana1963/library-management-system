import { Router } from 'express';
import type Database from 'better-sqlite3';
import { ApiError } from '../errors/api-error';
import { authenticatedUser, requireRole } from '../middleware/auth';
import {
  borrowBook,
  listAllActiveLoans,
  listMyActiveLoans,
  returnLoan,
} from '../services/loan-service';

export function createLoansRouter(database: Database.Database): Router {
  const router = Router();

  router.post('/', requireRole('member'), (request, response) => {
    const bookId = request.body?.bookId;
    if (typeof bookId !== 'string' || bookId.trim().length === 0) {
      throw new ApiError(400, 'INVALID_BOOK_ID', 'bookId must be a non-empty string');
    }

    const user = authenticatedUser(response);
    response.status(201).json(borrowBook(database, user.id, bookId, new Date()));
  });

  router.get('/mine', requireRole('member'), (_request, response) => {
    const user = authenticatedUser(response);
    response.json(listMyActiveLoans(database, user.id));
  });

  router.get('/', requireRole('librarian'), (_request, response) => {
    response.json(listAllActiveLoans(database));
  });

  router.post('/:id/return', (request, response) => {
    const user = authenticatedUser(response);
    response.json(returnLoan(database, request.params.id, user.id, user.role === 'librarian'));
  });

  return router;
}
