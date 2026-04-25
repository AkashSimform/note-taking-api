/**
 * Search Service
 * Full-text search and tag filtering using SQLite FTS5
 */

import type Database from 'better-sqlite3';
import type { Note, PaginatedResult, SearchOptions, NoteRow } from '../types.js';
import { calculateOffset, buildPaginationMetadata } from '../notes-core/pagination.js';
import { DatabaseError } from '../errors.js';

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
 * Search notes by keyword (FTS5 full-text search)
 */
export async function searchByKeyword(
  db: Database.Database,
  query: string,
  options: SearchOptions = {}
): Promise<PaginatedResult<Note>> {
  const page = options.page || 1;
  const pageSize = Math.min(options.pageSize || 50, 200);
  const offset = calculateOffset(page, pageSize);

  try {
    // Get total count
    const countStmt = db.prepare(`
      SELECT COUNT(*) as count
      FROM notes
      WHERE id IN (
        SELECT rowid FROM notes_fts WHERE notes_fts MATCH ?
      )
    `);
    const countRow = countStmt.get(query) as { count: number };
    const totalCount = countRow.count;

    // Get paginated results
    const stmt = db.prepare(`
      SELECT n.*
      FROM notes n
      INNER JOIN notes_fts fts ON n.rowid = fts.rowid
      WHERE notes_fts MATCH ?
      ORDER BY n.updatedAt DESC
      LIMIT ? OFFSET ?
    `);

    const rows = stmt.all(query, pageSize, offset) as NoteRow[];
    const data = rows.map(parseNoteRow);

    const pagination = buildPaginationMetadata(page, pageSize, totalCount);

    return { data, pagination };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to search notes: ${message}`);
  }
}

/**
 * Search notes by tags
 */
export async function searchByTags(
  db: Database.Database,
  tags: string[],
  options: SearchOptions = {}
): Promise<PaginatedResult<Note>> {
  const page = options.page || 1;
  const pageSize = Math.min(options.pageSize || 50, 200);
  const offset = calculateOffset(page, pageSize);
  const matchAll = options.matchAll !== false; // default true (AND logic)

  try {
    let whereClause: string;
    let params: unknown[];

    if (matchAll) {
      // AND logic: must have all tags
      whereClause = tags.map(() => `json_each.value = ?`).join(' OR ');
      const countCheck = tags.length;
      
      const countStmt = db.prepare(`
        SELECT COUNT(*) as count
        FROM notes n, json_each(n.tags)
        WHERE ${whereClause}
        GROUP BY n.id
        HAVING COUNT(DISTINCT json_each.value) = ?
      `);
      const countRow = countStmt.get(...tags, countCheck) as { count: number } | undefined;
      const totalCount = countRow?.count || 0;

      const stmt = db.prepare(`
        SELECT n.*
        FROM notes n, json_each(n.tags)
        WHERE ${whereClause}
        GROUP BY n.id
        HAVING COUNT(DISTINCT json_each.value) = ?
        ORDER BY n.updatedAt DESC
        LIMIT ? OFFSET ?
      `);

      params = [...tags, countCheck, pageSize, offset];
      const rows = stmt.all(...params) as NoteRow[];
      const data = rows.map(parseNoteRow);

      const pagination = buildPaginationMetadata(page, pageSize, totalCount);
      return { data, pagination };
    } else {
      // OR logic: must have at least one tag
      whereClause = tags.map(() => `json_each.value = ?`).join(' OR ');
      
      const countStmt = db.prepare(`
        SELECT COUNT(DISTINCT n.id) as count
        FROM notes n, json_each(n.tags)
        WHERE ${whereClause}
      `);
      const countRow = countStmt.get(...tags) as { count: number };
      const totalCount = countRow.count;

      const stmt = db.prepare(`
        SELECT DISTINCT n.*
        FROM notes n, json_each(n.tags)
        WHERE ${whereClause}
        ORDER BY n.updatedAt DESC
        LIMIT ? OFFSET ?
      `);

      params = [...tags, pageSize, offset];
      const rows = stmt.all(...params) as NoteRow[];
      const data = rows.map(parseNoteRow);

      const pagination = buildPaginationMetadata(page, pageSize, totalCount);
      return { data, pagination };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to search by tags: ${message}`);
  }
}

/**
 * Search notes combining keyword and tag filters
 */
export async function searchCombined(
  db: Database.Database,
  keyword: string,
  tags: string[],
  options: SearchOptions = {}
): Promise<PaginatedResult<Note>> {
  const page = options.page || 1;
  const pageSize = Math.min(options.pageSize || 50, 200);
  const offset = calculateOffset(page, pageSize);
  const matchAll = options.matchAll !== false;

  try {
    const tagWhere = tags.map(() => `json_each.value = ?`).join(' OR ');
    const tagCount = matchAll ? tags.length : 1;

    const countStmt = db.prepare(`
      SELECT COUNT(DISTINCT n.id) as count
      FROM notes n, json_each(n.tags)
      WHERE n.id IN (SELECT rowid FROM notes_fts WHERE notes_fts MATCH ?)
        AND (${tagWhere})
      ${matchAll ? `GROUP BY n.id HAVING COUNT(DISTINCT json_each.value) >= ?` : ''}
    `);
    
    const countParams = matchAll ? [keyword, ...tags, tagCount] : [keyword, ...tags];
    const countRow = countStmt.get(...countParams) as { count: number } | undefined;
    const totalCount = countRow?.count || 0;

    const stmt = db.prepare(`
      SELECT DISTINCT n.*
      FROM notes n
      INNER JOIN notes_fts fts ON n.rowid = fts.rowid
      CROSS JOIN json_each(n.tags)
      WHERE notes_fts MATCH ?
        AND (${tagWhere})
      ${matchAll ? `GROUP BY n.id HAVING COUNT(DISTINCT json_each.value) >= ?` : ''}
      ORDER BY n.updatedAt DESC
      LIMIT ? OFFSET ?
    `);

    const params = matchAll 
      ? [keyword, ...tags, tagCount, pageSize, offset]
      : [keyword, ...tags, pageSize, offset];
      
    const rows = stmt.all(...params) as NoteRow[];
    const data = rows.map(parseNoteRow);

    const pagination = buildPaginationMetadata(page, pageSize, totalCount);
    return { data, pagination };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DatabaseError(`Failed to search notes: ${message}`);
  }
}
