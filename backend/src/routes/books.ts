import { Router } from 'express';
import type Database from 'better-sqlite3';
import { ApiError } from '../errors/api-error';
import { requireRole } from '../middleware/auth';
import { listBooks } from '../services/book-service';

export function createBooksRouter(database: Database.Database): Router {
  const router = Router();

  router.get('/', requireRole('member'), (request, response) => {
    const search = request.query.search;
    if (search !== undefined && typeof search !== 'string') {
      throw new ApiError(400, 'INVALID_SEARCH', 'The search parameter must be a single string');
    }
    response.json(listBooks(database, search ?? ''));
  });

  return router;
}
