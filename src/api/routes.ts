/**
 * API Routes and Handlers
 * REST API endpoints for notes application
 */

import type Database from 'better-sqlite3';
import { createNote, getNote, updateNote, deleteNote, listNotes } from '../lib/notes-core/note-service.js';
import { searchByKeyword, searchByTags, searchCombined } from '../lib/notes-search/search-service.js';
import { generateSummary } from '../lib/notes-ai-summary/summary-service.js';
import {
  ValidationError,
  NotFoundError,
  ConflictError,
  DatabaseError,
  AIServiceError,
  TimeoutError,
  formatError,
} from '../lib/errors.js';

export interface APIRequest {
  method: string;
  path: string;
  body?: unknown;
  query?: Record<string, string>;
}

export interface APIResponse {
  status: number;
  body: unknown;
}

/**
 * Handle API errors and convert to HTTP responses
 */
function handleError(error: unknown): APIResponse {
  if (error instanceof ValidationError) {
    return { status: error.statusCode, body: formatError(error) };
  }
  if (error instanceof NotFoundError) {
    return { status: error.statusCode, body: formatError(error) };
  }
  if (error instanceof ConflictError) {
    return { status: error.statusCode, body: formatError(error) };
  }
  if (error instanceof TimeoutError) {
    return { status: error.statusCode, body: formatError(error) };
  }
  if (error instanceof AIServiceError) {
    return { status: error.statusCode, body: formatError(error) };
  }
  if (error instanceof DatabaseError) {
    return { status: error.statusCode, body: formatError(error) };
  }

  // Unknown error
  return {
    status: 500,
    body: {
      name: 'InternalServerError',
      message: error instanceof Error ? error.message : 'Unknown error',
    },
  };
}

/**
 * Route handler function type
 */
type RouteHandler = (db: Database.Database, req: APIRequest) => Promise<APIResponse>;

/**
 * API Routes
 */
export const routes: Record<string, RouteHandler> = {
  // POST /notes - Create note
  'POST /notes': async (db, req) => {
    try {
      const input = req.body as { title: string; content: string; tags?: string[] };
      const note = await createNote(db, input);
      return { status: 201, body: note };
    } catch (error) {
      return handleError(error);
    }
  },

  // GET /notes - List notes with pagination
  'GET /notes': async (db, req) => {
    try {
      const page = req.query?.['page'] ? parseInt(req.query['page'], 10) : undefined;
      const pageSize = req.query?.['pageSize'] ? parseInt(req.query['pageSize'], 10) : undefined;
      const options: { page?: number; pageSize?: number } = {};
      if (page !== undefined) options.page = page;
      if (pageSize !== undefined) options.pageSize = pageSize;
      const result = await listNotes(db, options);
      return { status: 200, body: result };
    } catch (error) {
      return handleError(error);
    }
  },

  // GET /notes/:id - Get note by ID
  'GET /notes/:id': async (db, req) => {
    try {
      const id = req.path.split('/')[2];
      if (!id) {
        throw new ValidationError('Note ID is required', ['Invalid path']);
      }
      const note = await getNote(db, id);
      if (!note) {
        throw new NotFoundError('Note', id);
      }
      return { status: 200, body: note };
    } catch (error) {
      return handleError(error);
    }
  },

  // PATCH /notes/:id - Update note
  'PATCH /notes/:id': async (db, req) => {
    try {
      const id = req.path.split('/')[2];
      if (!id) {
        throw new ValidationError('Note ID is required', ['Invalid path']);
      }
      const input = req.body as { title?: string; content?: string; tags?: string[]; version: number };
      const note = await updateNote(db, id, input);
      return { status: 200, body: note };
    } catch (error) {
      return handleError(error);
    }
  },

  // DELETE /notes/:id - Delete note
  'DELETE /notes/:id': async (db, req) => {
    try {
      const id = req.path.split('/')[2];
      if (!id) {
        throw new ValidationError('Note ID is required', ['Invalid path']);
      }
      await deleteNote(db, id);
      return { status: 204, body: null };
    } catch (error) {
      return handleError(error);
    }
  },

  // GET /notes/search - Search notes
  'GET /notes/search': async (db, req) => {
    try {
      const keyword = req.query?.['q'] || '';
      const tagsParam = req.query?.['tags'] || '';
      const tags = tagsParam ? tagsParam.split(',').map(t => t.trim()) : [];
      const page = req.query?.['page'] ? parseInt(req.query['page'], 10) : undefined;
      const pageSize = req.query?.['pageSize'] ? parseInt(req.query['pageSize'], 10) : undefined;
      const matchAll = req.query?.['matchAll'] !== 'false';

      const options: { page?: number; pageSize?: number; matchAll?: boolean } = {};
      if (page !== undefined) options.page = page;
      if (pageSize !== undefined) options.pageSize = pageSize;
      if (matchAll !== undefined) options.matchAll = matchAll;

      let result;
      if (keyword && tags.length > 0) {
        result = await searchCombined(db, keyword, tags, options);
      } else if (keyword) {
        result = await searchByKeyword(db, keyword, options);
      } else if (tags.length > 0) {
        result = await searchByTags(db, tags, options);
      } else {
        const listOptions: { page?: number; pageSize?: number } = {};
        if (page !== undefined) listOptions.page = page;
        if (pageSize !== undefined) listOptions.pageSize = pageSize;
        result = await listNotes(db, listOptions);
      }

      return { status: 200, body: result };
    } catch (error) {
      return handleError(error);
    }
  },

  // POST /notes/:id/summary - Generate AI summary
  'POST /notes/:id/summary': async (db, req) => {
    try {
      const id = req.path.split('/')[2];
      if (!id) {
        throw new ValidationError('Note ID is required', ['Invalid path']);
      }

      const note = await getNote(db, id);
      if (!note) {
        throw new NotFoundError('Note', id);
      }

      const summaryResult = await generateSummary(note.content);

      // Update note with summary
      const updated = await updateNote(db, id, {
        summary: summaryResult.summary,
        summaryModelVersion: summaryResult.modelVersion,
        summaryGeneratedAt: summaryResult.generatedAt,
        version: note.version,
      });

      return { status: 200, body: updated };
    } catch (error) {
      return handleError(error);
    }
  },
};

/**
 * Handle API request
 */
export async function handleRequest(
  db: Database.Database,
  req: APIRequest
): Promise<APIResponse> {
  // Check exact match first
  let handler = routes[`${req.method} ${req.path}`];

  // If no exact match, try pattern matching for :id/summary routes
  if (!handler && req.path.match(/^\/notes\/[^/]+\/summary$/)) {
    handler = routes['POST /notes/:id/summary'];
  }

  // If no exact match, try pattern matching for :id routes
  if (!handler && req.path.match(/^\/notes\/[^/]+$/)) {
    handler = routes[`${req.method} /notes/:id`];
  }

  if (!handler) {
    return {
      status: 404,
      body: { error: 'Not Found', message: `Route ${req.method} ${req.path} not found` },
    };
  }

  return handler(db, req);
}
