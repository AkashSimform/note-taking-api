/**
 * Notes Core Library
 * Public API exports for CRUD operations
 */

export { createNote, getNote, updateNote, deleteNote, listNotes } from './note-service.js';
export { validateNote, normalizeTags } from './validation.js';
export { calculateOffset, buildPaginationMetadata } from './pagination.js';
export type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
  PaginatedResult,
  SearchOptions,
  ValidationResult,
} from './types.js';
