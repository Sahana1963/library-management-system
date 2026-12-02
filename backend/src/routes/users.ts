import { Router } from 'express';
import type Database from 'better-sqlite3';
import { listUsers } from '../services/user-service';

export function createUsersRouter(database: Database.Database): Router {
  const router = Router();

  router.get('/', (_request, response) => {
    response.json(listUsers(database));
  });

  return router;
}
