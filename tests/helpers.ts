/**
 * Test Utilities and Helpers
 * Reusable functions for setting up test environment
 * Based on plan.md testing strategy
 */

import type Database from 'better-sqlite3';
import { createConnection, closeConnection } from '../src/db/connection.js';
import { initializeDatabase } from '../src/db/init.js';
import type { CreateNoteInput, SummaryResult } from '../src/lib/types.js';

/**
 * Create in-memory test database with schema applied
 */
export function createTestDB(): Database.Database {
  const db = createConnection(null, true); // memory = true
  initializeDatabase(db);
  return db;
}

/**
 * Reset test database (clear all tables)
 */
export function resetDB(db: Database.Database): void {
  db.exec('DELETE FROM notes');
  db.exec('DELETE FROM notes_fts');
}

/**
 * Close test database
 */
export function closeTestDB(db: Database.Database): void {
  closeConnection(db);
}

/**
 * Mock AI service options
 */
export interface MockAIOptions {
  shouldSucceed?: boolean;
  summary?: string;
  delay?: number;
  error?: Error | null;
}

/**
 * Create mock AI service for testing
 */
export function mockAIService(options: MockAIOptions = {}): (content: string) => Promise<SummaryResult> {
  const {
    shouldSucceed = true,
    summary = 'This is a mock AI-generated summary for testing purposes.',
    delay = 0,
    error = null,
  } = options;

  return async (_content: string): Promise<SummaryResult> => {
    // Simulate delay
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // Simulate error
    if (!shouldSucceed || error) {
      throw error || new Error('Mock AI service error');
    }

    // Return mock result
    return {
      summary,
      modelVersion: 'mock-model-v1',
      generatedAt: new Date().toISOString(),
      attempts: 1,
      duration: delay,
    };
  };
}

/**
 * Create sample note data for testing
 */
export function createSampleNote(overrides: Partial<CreateNoteInput> = {}): CreateNoteInput {
  return {
    title: 'Test Note',
    content: 'This is test content for the note.',
    tags: ['test', 'sample'],
    ...overrides,
  };
}

/**
 * Create multiple sample notes
 */
export function createSampleNotes(
  count: number,
  customizer: ((base: CreateNoteInput, index: number) => CreateNoteInput) | null = null
): CreateNoteInput[] {
  return Array.from({ length: count }, (_, i) => {
    const base: CreateNoteInput = {
      title: `Test Note ${i + 1}`,
      content: `This is test content for note ${i + 1}.`,
      tags: i % 2 === 0 ? ['test', 'even'] : ['test', 'odd'],
    };
    return customizer ? customizer(base, i) : base;
  });
}

/**
 * Wait for a specified duration
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Assert that a function throws an error
 */
export async function assertThrows(
  fn: () => Promise<unknown> | unknown,
  errorType?: new (...args: any[]) => Error | string
): Promise<Error> {
  let error: Error | null = null;
  
  try {
    await fn();
  } catch (err) {
    error = err instanceof Error ? err : new Error(String(err));
  }
  
  if (!error) {
    throw new Error('Expected function to throw an error');
  }
  
  if (errorType) {
    if (typeof errorType === 'function') {
      if (!(error instanceof errorType)) {
        throw new Error(
          `Expected error to be instance of ${errorType.name}, got ${error.constructor.name}`
        );
      }
    } else if (typeof errorType === 'string') {
      if (!error.message.includes(errorType)) {
        throw new Error(
          `Expected error message to include "${errorType}", got "${error.message}"`
        );
      }
    }
  }
  
  return error;
}

/**
 * Get current timestamp in ISO 8601 format
 */
export function getTimestamp(): string {
  return new Date().toISOString();
}
