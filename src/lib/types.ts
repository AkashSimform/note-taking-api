/**
 * Type Definitions
 * Core TypeScript types and interfaces for the notes application
 * Based on data-model.md and contracts/libraries.md
 */

/**
 * Note entity with all fields
 */
export interface Note {
  /** UUID v4 identifier */
  id: string;
  /** Note title (1-500 characters) */
  title: string;
  /** Note content (1-100,000 characters) */
  content: string;
  /** Optional tags (0-20 tags, 1-50 chars each) */
  tags: string[] | null;
  /** AI-generated summary (2-3 sentences) */
  summary: string | null;
  /** AI model version (e.g., "gpt-4o-mini-2024-07-18") */
  summaryModelVersion: string | null;
  /** ISO 8601 timestamp when summary was generated */
  summaryGeneratedAt: string | null;
  /** ISO 8601 timestamp when note was created */
  createdAt: string;
  /** ISO 8601 timestamp when note was last updated */
  updatedAt: string;
  /** Optimistic locking version (increments on each update) */
  version: number;
}

/**
 * Paginated result wrapper
 */
export interface PaginatedResult<T> {
  /** Array of items for current page */
  data: T[];
  /** Pagination metadata */
  pagination: {
    /** Current page number (1-based) */
    page: number;
    /** Number of items per page */
    pageSize: number;
    /** Total number of items across all pages */
    totalCount: number;
    /** Total number of pages */
    totalPages: number;
    /** Whether there are more pages available */
    hasMore: boolean;
  };
}

/**
 * Validation result
 */
export interface ValidationResult {
  /** Whether validation passed */
  valid: boolean;
  /** Array of validation error messages (empty if valid) */
  errors: string[];
}

/**
 * AI summary generation result
 */
export interface SummaryResult {
  /** Generated summary text */
  summary: string;
  /** AI model version used */
  modelVersion: string;
  /** ISO 8601 timestamp */
  generatedAt: string;
  /** Number of retry attempts made */
  attempts: number;
  /** Time taken in milliseconds */
  duration: number;
}

/**
 * Input for creating a new note
 */
export interface CreateNoteInput {
  /** Note title (required, 1-500 chars) */
  title: string;
  /** Note content (required, 1-100,000 chars) */
  content: string;
  /** Optional tags array */
  tags?: string[] | null;
}

/**
 * Input for updating an existing note
 */
export interface UpdateNoteInput {
  /** Updated title (optional) */
  title?: string;
  /** Updated content (optional) */
  content?: string;
  /** Updated tags (optional) */
  tags?: string[] | null;
  /** Updated summary (optional) */
  summary?: string | null;
  /** Updated model version (optional) */
  summaryModelVersion?: string | null;
  /** Updated generation timestamp (optional) */
  summaryGeneratedAt?: string | null;
  /** Current version for optimistic locking (required) */
  version: number;
}

/**
 * Options for search and pagination
 */
export interface SearchOptions {
  /** Page number (1-based), default 1 */
  page?: number;
  /** Items per page (max 200), default 50 */
  pageSize?: number;
  /** For tag search: true = AND logic, false = OR logic, default true */
  matchAll?: boolean;
}

/**
 * AI service configuration
 */
export interface AIServiceConfig {
  /** OpenAI API key */
  apiKey: string;
  /** Model name (e.g., "gpt-4o-mini") */
  model: string;
  /** Request timeout in milliseconds */
  timeout: number;
  /** Maximum retry attempts */
  maxRetries: number;
  /** Model temperature (0.0-1.0) */
  temperature: number;
  /** Maximum tokens for completion */
  maxTokens: number;
}

/**
 * Database row from SQLite (before parsing)
 */
export interface NoteRow {
  id: string;
  title: string;
  content: string;
  tags: string | null; // JSON string
  summary: string | null;
  summaryModelVersion: string | null;
  summaryGeneratedAt: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}
