/**
 * Database Connection Manager
 * Manages SQLite database connections with WAL mode enabled
 * Based on plan.md and data-model.md specifications
 */

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Get database path from environment or default
 */
export function getDbPath(): string {
  return process.env['DB_PATH'] || join(__dirname, '../../data/notes.db');
}

/**
 * Create database connection with WAL mode enabled
 */
export function createConnection(path: string | null = null, memory: boolean = false): Database.Database {
  const dbPath = memory ? ':memory:' : (path || getDbPath());
  
  // Ensure data directory exists (skip for in-memory)
  if (!memory && dbPath !== ':memory:') {
    const dataDir = dirname(dbPath);
    if (!existsSync(dataDir)) {
      mkdirSync(dataDir, { recursive: true });
    }
  }
  
  // Create database connection
  const db = new Database(dbPath, {
    verbose: process.env['NODE_ENV'] === 'development' ? console.log : undefined,
  });
  
  // Enable WAL mode for better concurrency (skip for in-memory)
  if (!memory && process.env['DB_WAL_MODE'] !== 'false') {
    db.pragma('journal_mode = WAL');
  }
  
  // Set foreign keys enforcement
  db.pragma('foreign_keys = ON');
  
  // Set busy timeout to handle concurrent writes
  db.pragma('busy_timeout = 5000');
  
  return db;
}

/**
 * Close database connection gracefully
 */
export function closeConnection(db: Database.Database): void {
  if (db && db.open) {
    db.close();
  }
}

/**
 * Execute database query with error handling
 */
export function executeQuery(db: Database.Database, sql: string, params: unknown[] = []): Database.RunResult {
  try {
    const stmt = db.prepare(sql);
    return stmt.run(...params);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Database query failed: ${message}`);
  }
}

/**
 * Execute database query and return all rows
 */
export function queryAll<T = unknown>(db: Database.Database, sql: string, params: unknown[] = []): T[] {
  try {
    const stmt = db.prepare(sql);
    return stmt.all(...params) as T[];
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Database query failed: ${message}`);
  }
}

/**
 * Execute database query and return first row
 */
export function queryOne<T = unknown>(db: Database.Database, sql: string, params: unknown[] = []): T | null {
  try {
    const stmt = db.prepare(sql);
    const result = stmt.get(...params);
    return (result as T) || null;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Database query failed: ${message}`);
  }
}

/**
 * Begin database transaction
 */
export function transaction<T>(db: Database.Database, fn: () => T): T {
  return db.transaction(fn)();
}
