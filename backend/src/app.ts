import express, { type ErrorRequestHandler } from 'express';
import type Database from 'better-sqlite3';
import { ApiError } from './errors/api-error';
import { requireMockUser } from './middleware/auth';
import { createBooksRouter } from './routes/books';
import { createLoansRouter } from './routes/loans';
import { createUsersRouter } from './routes/users';

export function createApp(database: Database.Database): express.Express {
  const app = express();

  app.use(express.json());
  app.use('/api/users', createUsersRouter(database));
  app.use('/api', requireMockUser(database));
  app.use('/api/books', createBooksRouter(database));
  app.use('/api/loans', createLoansRouter(database));

  app.use((_request, response) => {
    response.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
    });
  });

  const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (error instanceof ApiError) {
      response.status(error.status).json({
        error: { code: error.code, message: error.message },
      });
      return;
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'type' in error &&
      error.type === 'entity.parse.failed'
    ) {
      response.status(400).json({
        error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' },
      });
      return;
    }

    console.error(error);
    response.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred' },
    });
  };
  app.use(errorHandler);

  return app;
}
