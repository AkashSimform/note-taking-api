/**
 * API Integration Tests
 * Test all REST API endpoints
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createTestDB, closeTestDB, createSampleNote } from '../helpers.js';
import { createNote } from '../../src/lib/notes-core/note-service.js';
import { handleRequest, type APIRequest } from '../../src/api/routes.js';

describe('API endpoints', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDB();
  });

  afterEach(() => {
    closeTestDB(db);
  });

  describe('POST /notes', () => {
    it('should create note and return 201', async () => {
      const req: APIRequest = {
        method: 'POST',
        path: '/notes',
        body: createSampleNote(),
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('title');
    });

    it('should return 400 for invalid input', async () => {
      const req: APIRequest = {
        method: 'POST',
        path: '/notes',
        body: { title: '', content: 'Content' },
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(400);
    });
  });

  describe('GET /notes', () => {
    it('should list notes with pagination', async () => {
      await createNote(db, createSampleNote());
      await createNote(db, createSampleNote({ title: 'Note 2' }));

      const req: APIRequest = {
        method: 'GET',
        path: '/notes',
        query: { page: '1', pageSize: '50' },
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('pagination');
    });
  });

  describe('GET /notes/:id', () => {
    it('should return note by ID', async () => {
      const note = await createNote(db, createSampleNote());

      const req: APIRequest = {
        method: 'GET',
        path: `/notes/${note.id}`,
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id', note.id);
    });

    it('should return 404 for non-existent ID', async () => {
      const req: APIRequest = {
        method: 'GET',
        path: '/notes/00000000-0000-4000-8000-000000000000',
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /notes/:id', () => {
    it('should update note and return 200', async () => {
      const note = await createNote(db, createSampleNote());

      const req: APIRequest = {
        method: 'PATCH',
        path: `/notes/${note.id}`,
        body: { title: 'Updated Title', version: 1 },
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('title', 'Updated Title');
      expect(res.body).toHaveProperty('version', 2);
    });

    it('should return 409 for version conflict', async () => {
      const note = await createNote(db, createSampleNote());

      const req: APIRequest = {
        method: 'PATCH',
        path: `/notes/${note.id}`,
        body: { title: 'Updated', version: 99 },
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(409);
    });
  });

  describe('DELETE /notes/:id', () => {
    it('should delete note and return 204', async () => {
      const note = await createNote(db, createSampleNote());

      const req: APIRequest = {
        method: 'DELETE',
        path: `/notes/${note.id}`,
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(204);
    });

    it('should return 404 for non-existent ID', async () => {
      const req: APIRequest = {
        method: 'DELETE',
        path: '/notes/00000000-0000-4000-8000-000000000000',
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(404);
    });
  });

  describe('GET /notes/search', () => {
    beforeEach(async () => {
      await createNote(db, createSampleNote({
        title: 'JavaScript Tutorial',
        content: 'Learn JavaScript',
        tags: ['javascript', 'programming'],
      }));
      await createNote(db, createSampleNote({
        title: 'Python Guide',
        content: 'Learn Python',
        tags: ['python', 'programming'],
      }));
    });

    it('should search by keyword', async () => {
      const req: APIRequest = {
        method: 'GET',
        path: '/notes/search',
        query: { q: 'JavaScript' },
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
    });

    it('should search by tags', async () => {
      const req: APIRequest = {
        method: 'GET',
        path: '/notes/search',
        query: { tags: 'javascript,programming' },
      };

      const res = await handleRequest(db, req);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
    });
  });
});
