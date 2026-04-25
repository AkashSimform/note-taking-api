/**
 * Integration Tests for search operations
 * Tests full-text search and tag filtering
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createTestDB, closeTestDB, resetDB, createSampleNote } from '../helpers.js';
import { createNote } from '../../src/lib/notes-core/note-service.js';
import {
  searchByKeyword,
  searchByTags,
  searchCombined,
} from '../../src/lib/notes-search/search-service.js';

describe('search operations', () => {
  let db: Database.Database;

  beforeEach(async () => {
    db = createTestDB();
    
    // Create test notes
    await createNote(db, createSampleNote({
      title: 'JavaScript Tutorial',
      content: 'Learn JavaScript programming basics',
      tags: ['javascript', 'programming', 'tutorial'],
    }));
    
    await createNote(db, createSampleNote({
      title: 'TypeScript Guide',
      content: 'TypeScript is a superset of JavaScript',
      tags: ['typescript', 'javascript', 'programming'],
    }));
    
    await createNote(db, createSampleNote({
      title: 'Python Basics',
      content: 'Introduction to Python programming',
      tags: ['python', 'programming', 'basics'],
    }));
    
    await createNote(db, createSampleNote({
      title: 'Database Design',
      content: 'Learn about database schemas and relationships',
      tags: ['database', 'design'],
    }));
  });

  afterEach(() => {
    closeTestDB(db);
  });

  describe('searchByKeyword', () => {
    it('should find notes by title keyword', async () => {
      const result = await searchByKeyword(db, 'JavaScript');
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.some(note => note.title.includes('JavaScript'))).toBe(true);
    });

    it('should find notes by content keyword', async () => {
      const result = await searchByKeyword(db, 'programming');
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.some(note => note.content.toLowerCase().includes('programming'))).toBe(true);
    });

    it('should be case-insensitive', async () => {
      const result1 = await searchByKeyword(db, 'JAVASCRIPT');
      const result2 = await searchByKeyword(db, 'javascript');
      
      expect(result1.data).toHaveLength(result2.data.length);
    });

    it('should return empty results for no matches', async () => {
      const result = await searchByKeyword(db, 'nonexistent');
      
      expect(result.data).toHaveLength(0);
      expect(result.pagination.totalCount).toBe(0);
    });

    it('should support pagination', async () => {
      const result = await searchByKeyword(db, 'programming', { page: 1, pageSize: 2 });
      
      expect(result.data.length).toBeLessThanOrEqual(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.pageSize).toBe(2);
    });
  });

  describe('searchByTags', () => {
    it('should find notes with single tag', async () => {
      const result = await searchByTags(db, ['javascript']);
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.every(note => note.tags?.includes('javascript'))).toBe(true);
    });

    it('should find notes with ALL tags (AND logic)', async () => {
      const result = await searchByTags(db, ['javascript', 'programming'], { matchAll: true });
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.every(note => 
        note.tags?.includes('javascript') && note.tags?.includes('programming')
      )).toBe(true);
    });

    it('should find notes with ANY tag (OR logic)', async () => {
      const result = await searchByTags(db, ['python', 'database'], { matchAll: false });
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.some(note => 
        note.tags?.includes('python') || note.tags?.includes('database')
      )).toBe(true);
    });

    it('should support pagination', async () => {
      const result = await searchByTags(db, ['programming'], { page: 1, pageSize: 2 });
      
      expect(result.data.length).toBeLessThanOrEqual(2);
      expect(result.pagination.page).toBe(1);
    });
  });

  describe('searchCombined', () => {
    it('should combine keyword and tag filters', async () => {
      const result = await searchCombined(db, 'programming', ['javascript']);
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.every(note => 
        note.tags?.includes('javascript') &&
        (note.title.toLowerCase().includes('programming') ||
         note.content.toLowerCase().includes('programming'))
      )).toBe(true);
    });

    it('should support pagination', async () => {
      const result = await searchCombined(db, 'programming', ['javascript'], {
        page: 1,
        pageSize: 10,
      });
      
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.pageSize).toBe(10);
    });
  });
});
