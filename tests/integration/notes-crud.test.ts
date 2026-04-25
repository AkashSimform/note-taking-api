/**
 * Integration Tests for notes CRUD operations
 * Tests with real SQLite database (in-memory)
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createTestDB, closeTestDB, resetDB, createSampleNote } from '../helpers.js';
import { createNote, getNote, updateNote, deleteNote, listNotes } from '../../src/lib/notes-core/note-service.js';
import { ValidationError, NotFoundError, ConflictError } from '../../src/lib/errors.js';

describe('notes CRUD operations', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDB();
  });

  afterEach(() => {
    closeTestDB(db);
  });

  describe('createNote', () => {
    it('should create note with UUID and timestamps', async () => {
      const input = createSampleNote();
      const note = await createNote(db, input);

      expect(note.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(note.title).toBe(input.title);
      expect(note.content).toBe(input.content);
      expect(note.tags).toEqual(input.tags);
      expect(note.createdAt).toBeDefined();
      expect(note.updatedAt).toBeDefined();
      expect(note.version).toBe(1);
      expect(note.summary).toBeNull();
    });

    it('should normalize tags on creation', async () => {
      const input = createSampleNote({ tags: ['  TAG1  ', 'tag2', 'TAG1'] });
      const note = await createNote(db, input);

      expect(note.tags).toEqual(['tag1', 'tag2']);
    });

    it('should throw ValidationError for missing title', async () => {
      const input = createSampleNote({ title: '' });
      
      await expect(createNote(db, input)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for invalid input', async () => {
      const input = createSampleNote({ title: 'a'.repeat(501) });
      
      await expect(createNote(db, input)).rejects.toThrow(ValidationError);
    });
  });

  describe('getNote', () => {
    it('should retrieve note by ID with correct data', async () => {
      const input = createSampleNote();
      const created = await createNote(db, input);
      
      const note = await getNote(db, created.id);

      expect(note).toBeDefined();
      expect(note?.id).toBe(created.id);
      expect(note?.title).toBe(input.title);
      expect(note?.content).toBe(input.content);
      expect(note?.tags).toEqual(input.tags);
    });

    it('should return null for non-existent ID', async () => {
      const note = await getNote(db, '00000000-0000-4000-8000-000000000000');
      expect(note).toBeNull();
    });
  });

  describe('updateNote', () => {
    it('should update title only (partial update)', async () => {
      const input = createSampleNote();
      const created = await createNote(db, input);
      
      const updated = await updateNote(db, created.id, {
        title: 'Updated Title',
        version: 1,
      });

      expect(updated.title).toBe('Updated Title');
      expect(updated.content).toBe(input.content); // unchanged
      expect(updated.version).toBe(2);
    });

    it('should enforce optimistic locking with version field', async () => {
      const input = createSampleNote();
      const created = await createNote(db, input);
      
      // Simulate concurrent update
      await updateNote(db, created.id, { title: 'Update 1', version: 1 });
      
      // This should fail due to version mismatch
      await expect(
        updateNote(db, created.id, { title: 'Update 2', version: 1 })
      ).rejects.toThrow(ConflictError);
    });

    it('should throw NotFoundError for non-existent note', async () => {
      await expect(
        updateNote(db, '00000000-0000-4000-8000-000000000000', {
          title: 'Update',
          version: 1,
        })
      ).rejects.toThrow(NotFoundError);
    });

    it('should update tags correctly', async () => {
      const input = createSampleNote({ tags: ['tag1', 'tag2'] });
      const created = await createNote(db, input);
      
      const updated = await updateNote(db, created.id, {
        tags: ['tag3', 'tag4'],
        version: 1,
      });

      expect(updated.tags).toEqual(['tag3', 'tag4']);
    });
  });

  describe('deleteNote', () => {
    it('should remove note from database', async () => {
      const input = createSampleNote();
      const created = await createNote(db, input);
      
      await deleteNote(db, created.id);
      
      const note = await getNote(db, created.id);
      expect(note).toBeNull();
    });

    it('should throw NotFoundError for non-existent note', async () => {
      await expect(
        deleteNote(db, '00000000-0000-4000-8000-000000000000')
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('listNotes', () => {
    beforeEach(() => {
      resetDB(db);
    });

    it('should return default pagination (page 1, pageSize 50)', async () => {
      // Create 60 notes
      for (let i = 0; i < 60; i++) {
        await createNote(db, createSampleNote({ title: `Note ${i + 1}` }));
      }

      const result = await listNotes(db);

      expect(result.data).toHaveLength(50);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.pageSize).toBe(50);
      expect(result.pagination.totalCount).toBe(60);
      expect(result.pagination.totalPages).toBe(2);
      expect(result.pagination.hasMore).toBe(true);
    });

    it('should handle custom page size (max 200)', async () => {
      // Create 100 notes
      for (let i = 0; i < 100; i++) {
        await createNote(db, createSampleNote({ title: `Note ${i + 1}` }));
      }

      const result = await listNotes(db, { pageSize: 100 });

      expect(result.data).toHaveLength(100);
      expect(result.pagination.pageSize).toBe(100);
    });

    it('should return correct pagination metadata', async () => {
      // Create 150 notes
      for (let i = 0; i < 150; i++) {
        await createNote(db, createSampleNote({ title: `Note ${i + 1}` }));
      }

      const result = await listNotes(db, { page: 2, pageSize: 50 });

      expect(result.pagination).toEqual({
        page: 2,
        pageSize: 50,
        totalCount: 150,
        totalPages: 3,
        hasMore: true,
      });
    });

    it('should sort notes by updatedAt DESC', async () => {
      const note1 = await createNote(db, createSampleNote({ title: 'Note 1' }));
      await new Promise(resolve => setTimeout(resolve, 10));
      const note2 = await createNote(db, createSampleNote({ title: 'Note 2' }));
      await new Promise(resolve => setTimeout(resolve, 10));
      const note3 = await createNote(db, createSampleNote({ title: 'Note 3' }));

      const result = await listNotes(db);

      expect(result.data[0]?.id).toBe(note3.id);
      expect(result.data[1]?.id).toBe(note2.id);
      expect(result.data[2]?.id).toBe(note1.id);
    });

    it('should return empty list with totalCount 0', async () => {
      const result = await listNotes(db);

      expect(result.data).toHaveLength(0);
      expect(result.pagination.totalCount).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
      expect(result.pagination.hasMore).toBe(false);
    });

    it('should return correct offset for page 2 (notes 51-100)', async () => {
      // Create 100 notes
      const notes = [];
      for (let i = 0; i < 100; i++) {
        const note = await createNote(db, createSampleNote({ title: `Note ${i + 1}` }));
        notes.push(note);
      }

      const page1 = await listNotes(db, { page: 1, pageSize: 50 });
      const page2 = await listNotes(db, { page: 2, pageSize: 50 });

      expect(page2.data).toHaveLength(50);
      expect(page2.data[0]?.id).not.toBe(page1.data[0]?.id);
    });
  });
});
