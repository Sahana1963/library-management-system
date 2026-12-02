import type Database from 'better-sqlite3';
import type { MockUser } from '../types';

export function listUsers(database: Database.Database): MockUser[] {
  return database
    .prepare('SELECT id, name, email, role FROM users ORDER BY role DESC, name COLLATE NOCASE')
    .all() as MockUser[];
}

export function findUser(database: Database.Database, userId: string): MockUser | undefined {
  return database
    .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
    .get(userId) as MockUser | undefined;
}
