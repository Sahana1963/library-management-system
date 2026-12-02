import type { RequestHandler, Response } from 'express';
import type Database from 'better-sqlite3';
import { ApiError } from '../errors/api-error';
import { findUser } from '../services/user-service';
import type { MockUser, UserRole } from '../types';

export interface AuthenticatedLocals {
  user?: MockUser;
}

export function requireMockUser(database: Database.Database): RequestHandler {
  return (request, response, next) => {
    const userId = request.header('X-User-Id');
    if (!userId) {
      next(new ApiError(401, 'UNAUTHENTICATED', 'A valid X-User-Id header is required'));
      return;
    }

    const user = findUser(database, userId);
    if (!user) {
      next(new ApiError(401, 'UNAUTHENTICATED', 'A valid X-User-Id header is required'));
      return;
    }

    response.locals.user = user;
    next();
  };
}

export function requireRole(role: UserRole): RequestHandler {
  return (_request, response, next) => {
    const user = response.locals.user as MockUser | undefined;
    if (!user || user.role !== role) {
      next(new ApiError(403, 'FORBIDDEN', `This action requires the ${role} role`));
      return;
    }
    next();
  };
}

export function authenticatedUser(response: Response): MockUser {
  const user = response.locals.user as MockUser | undefined;
  if (!user) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'A valid X-User-Id header is required');
  }
  return user;
}
