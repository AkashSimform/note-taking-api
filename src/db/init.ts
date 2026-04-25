/**
 * Database Initialization Script
 * Applies schema.sql to create tables, indexes, and triggers
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createConnection, closeConnection } from './connection.js';
import type Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Initialize database with schema
 */
export function initializeDatabase(db: Database.Database | null = null): Database.Database {
  const shouldClose = !db;
  const database = db || createConnection();
  
  try {
    // Read schema file
    const schemaPath = join(__dirname, 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf8');
    
    // Execute the full schema at once (SQLite can handle multiple statements)
    database.exec(schema);
    
    console.log('✓ Database initialized successfully');
    
    // Don't close if db was provided externally
    if (shouldClose) {
      closeConnection(database);
    }
    
    return database;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('✗ Database initialization failed:', message);
    if (shouldClose && database) {
      closeConnection(database);
    }
    throw error;
  }
}

// Run initialization if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    initializeDatabase();
    process.exit(0);
  } catch (error) {
    process.exit(1);
  }
}
