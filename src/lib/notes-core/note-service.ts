/**
 * Note Service
 * CRUD operations for notes
 */

import type Database from 'better-sqlite3';
import { randomUUID } from 'crypto';
import type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
  PaginatedResult,
  SearchOptions,
  NoteRow,
} from './types.js';
import { validateNote, normalizeTags } from './validation.js';
import { calculateOffset, buildPaginationMetadata } from './pagination.js';
import {
  ValidationError,
  NotFoundError,
  ConflictError,
  DatabaseError,
} from '../errors.js';

/**
 * Parse note row from database
 */
function parseNoteRow(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    tags: row.tags ? JSON.parse(row.tags) : null,
    summary: row.summary,
    summaryModelVersion: row.summaryModelVersion,
    summaryGeneratedAt: row.summaryGeneratedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    version: row.version,
  };
}

/**
 * Create a new note
 */
export async function createNote(
  db: Database.Database,
  input: CreateNoteInput
): Promise<Note> {
  // Validate input
  const validation = validateNote(input);
  if (!validation.valid) {
    throw new ValidationError('Invalid note data', validation.errors);
  }

  // Normalize tags
  const normalizedTags = input.tags ? normalizeTags(input.tags) : null;

  // Generate UUID
  const id = randomUUID();
  const now = new Date().toISOString();

  try {
    const stmt = db.prepare(`
      INSERT INTO notes (id, title, content, tags, createdAt, updatedAt, version)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);

    stmt.run(
      id,
      input.title,
      input.content,
      normalizedTags ? JSON.stringify(normalizedTags) : null,
      now,
      now
    );

    const note = await getNote(db, id);
    if (!note) {
      throw new DatabaseError('Failed to create note');
    }

    return note;
  } catch (error) {
    if (error instanceof ValidationError || error instanceof DatabaseError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to create note: ${message}`);
  }
}

/**
 * Get note by ID
 */
export async function getNote(
  db: Database.Database,
  id: string
): Promise<Note | null> {
  try {
    const stmt = db.prepare('SELECT * FROM notes WHERE id = ?');
    const row = stmt.get(id) as NoteRow | undefined;

    return row ? parseNoteRow(row) : null;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to get note: ${message}`);
  }
}

/**
 * Update note with optimistic locking
 */
export async function updateNote(
  db: Database.Database,
  id: string,
  input: UpdateNoteInput
): Promise<Note> {
  // Check if note exists
  const existing = await getNote(db, id);
  if (!existing) {
    throw new NotFoundError('Note', id);
  }

  // Check version for optimistic locking
  if (existing.version !== input.version) {
    throw new ConflictError(
      `Note has been modified. Expected version ${input.version}, found ${existing.version}`
    );
  }

  // Build update data
  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates['title'] = input.title;
  if (input.content !== undefined) updates['content'] = input.content;
  if (input.tags !== undefined) {
    updates['tags'] = input.tags ? JSON.stringify(normalizeTags(input.tags)) : null;
  }
  if (input.summary !== undefined) updates['summary'] = input.summary;
  if (input.summaryModelVersion !== undefined) {
    updates['summaryModelVersion'] = input.summaryModelVersion;
  }
  if (input.summaryGeneratedAt !== undefined) {
    updates['summaryGeneratedAt'] = input.summaryGeneratedAt;
  }

  // Validate partial update
  const validationInput = {
    title: input.title ?? existing.title,
    content: input.content ?? existing.content,
    tags: input.tags ?? existing.tags,
  };
  const validation = validateNote(validationInput);
  if (!validation.valid) {
    throw new ValidationError('Invalid update data', validation.errors);
  }

  try {
    // Build SET clause
    const setClause = Object.keys(updates)
      .map(key => `${key} = ?`)
      .join(', ');

    const stmt = db.prepare(`
      UPDATE notes
      SET ${setClause}, version = version + 1, updatedAt = ?
      WHERE id = ? AND version = ?
    `);

    const params = [
      ...Object.values(updates),
      new Date().toISOString(),
      id,
      input.version,
    ];

    const result = stmt.run(...params);

    if (result.changes === 0) {
      throw new ConflictError('Note has been modified by another process');
    }

    const updated = await getNote(db, id);
    if (!updated) {
      throw new DatabaseError('Failed to retrieve updated note');
    }

    return updated;
  } catch (error) {
    if (
      error instanceof ValidationError ||
      error instanceof ConflictError ||
      error instanceof DatabaseError
    ) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to update note: ${message}`);
  }
}

/**
 * Delete note by ID
 */
export async function deleteNote(
  db: Database.Database,
  id: string
): Promise<void> {
  // Check if note exists
  const existing = await getNote(db, id);
  if (!existing) {
    throw new NotFoundError('Note', id);
  }

  try {
    const stmt = db.prepare('DELETE FROM notes WHERE id = ?');
    stmt.run(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to delete note: ${message}`);
  }
}

/**
 * List notes with pagination
 */
export async function listNotes(
  db: Database.Database,
  options: SearchOptions = {}
): Promise<PaginatedResult<Note>> {
  const page = options.page || 1;
  const pageSize = Math.min(options.pageSize || 50, 200);
  const offset = calculateOffset(page, pageSize);

  try {
    // Get total count
    const countStmt = db.prepare('SELECT COUNT(*) as count FROM notes');
    const countRow = countStmt.get() as { count: number };
    const totalCount = countRow.count;

    // Get paginated notes
    const stmt = db.prepare(`
      SELECT * FROM notes
      ORDER BY updatedAt DESC
      LIMIT ? OFFSET ?
    `);

    const rows = stmt.all(pageSize, offset) as NoteRow[];
    const data = rows.map(parseNoteRow);

    const pagination = buildPaginationMetadata(page, pageSize, totalCount);

    return { data, pagination };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to list notes: ${message}`);
  }
}
