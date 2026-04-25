# Library Contracts: Notes API

**Date**: 2026-04-25  
**Feature**: [spec.md](../spec.md)  
**Plan**: [../plan.md](../plan.md)

## Purpose

Define the interface contracts for the three core libraries. These are **pure JavaScript modules** that can be used independently of the REST API layer. All libraries export functions with clear inputs/outputs and no hidden side effects (except where explicitly documented).

---

## notes-core

**Purpose**: Core note CRUD operations with validation and data transformation.

**Location**: `src/lib/notes-core/`

**Dependencies**: None (database connection injected)

**Exports**:

### `createNote(db, {title, content, tags})`

Create a new note with validation.

**Parameters**:
- `db`: SQLite database instance (better-sqlite3)
- `title`: string (1-500 chars, required)
- `content`: string (1-100,000 chars, required)
- `tags`: string[] (optional, 0-20 tags, each 1-50 chars)

**Returns**: `Note` object with generated ID and timestamps

**Throws**:
- `ValidationError`: If validation fails (invalid title, content, or tags)
- `DatabaseError`: If database operation fails

**Side Effects**: Inserts row into `notes` table and `notes_fts` table (via trigger)

**Example**:
```javascript
const note = createNote(db, {
  title: 'Meeting Notes',
  content: 'Discussed Q2 roadmap...',
  tags: ['work', 'meetings']
});
// Returns: { id: 'uuid', title: '...', ..., version: 1 }
```

---

### `getNote(db, id)`

Retrieve note by ID.

**Parameters**:
- `db`: SQLite database instance
- `id`: string (UUID)

**Returns**: `Note` object or `null` if not found

**Throws**: `DatabaseError` if query fails

**Side Effects**: None (read-only)

**Example**:
```javascript
const note = getNote(db, '550e8400-e29b-41d4-a716-446655440000');
if (!note) throw new Error('Note not found');
```

---

### `updateNote(db, id, {title, content, tags, version})`

Update note with optimistic locking (partial updates supported).

**Parameters**:
- `db`: SQLite database instance
- `id`: string (UUID)
- Updates object with optional fields:
  - `title`: string (1-500 chars, optional)
  - `content`: string (1-100,000 chars, optional)
  - `tags`: string[] (optional, replaces existing)
  - `version`: number (required for optimistic locking)

**Returns**: Updated `Note` object with incremented version

**Throws**:
- `ValidationError`: If validation fails
- `NotFoundError`: If note doesn't exist
- `ConflictError`: If version mismatch (concurrent update detected)
- `DatabaseError`: If database operation fails

**Side Effects**: Updates row in `notes` table and `notes_fts` table (via trigger), increments version

**Example**:
```javascript
const updated = updateNote(db, id, {
  title: 'Updated Title',
  version: 2
});
// Returns: { ..., title: 'Updated Title', version: 3 }
```

---

### `deleteNote(db, id)`

Permanently delete a note.

**Parameters**:
- `db`: SQLite database instance
- `id`: string (UUID)

**Returns**: `boolean` (true if deleted, false if not found)

**Throws**: `DatabaseError` if deletion fails

**Side Effects**: Deletes row from `notes` table and `notes_fts` table (via trigger)

**Example**:
```javascript
const deleted = deleteNote(db, id);
if (!deleted) console.log('Note not found');
```

---

### `listNotes(db, {page = 1, pageSize = 50})`

List notes with pagination, sorted by updatedAt descending.

**Parameters**:
- `db`: SQLite database instance
- `page`: number (1-indexed, default 1)
- `pageSize`: number (1-200, default 50)

**Returns**: `PaginatedResult<Note>` object:
```typescript
{
  notes: Note[],
  pagination: {
    page: number,
    pageSize: number,
    totalCount: number,
    totalPages: number,
    hasMore: boolean
  }
}
```

**Throws**:
- `ValidationError`: If invalid page/pageSize
- `DatabaseError`: If query fails

**Side Effects**: None (read-only)

**Example**:
```javascript
const result = listNotes(db, { page: 1, pageSize: 50 });
console.log(`Found ${result.totalCount} notes, showing page ${result.page}`);
```

---

### `validateNote({title, content, tags})`

Pure function to validate note data without database access.

**Parameters**:
- `title`: string
- `content`: string
- `tags`: string[]

**Returns**: `ValidationResult` object:
```typescript
{
  valid: boolean,
  errors: string[] // Empty if valid
}
```

**Throws**: Never (pure function)

**Side Effects**: None (pure function)

**Example**:
```javascript
const result = validateNote({ title: '', content: 'test', tags: [] });
if (!result.valid) {
  console.error('Validation errors:', result.errors);
}
```

---

## notes-search

**Purpose**: Search and filtering capabilities with full-text search and tag filtering.

**Location**: `src/lib/notes-search/`

**Dependencies**: notes-core (for pagination utilities)

**Exports**:

### `searchByKeyword(db, query, {page = 1, pageSize = 50})`

Search notes by keyword in title and content (case-insensitive, partial match).

**Parameters**:
- `db`: SQLite database instance
- `query`: string (search term)
- `page`: number (1-indexed)
- `pageSize`: number (1-200)

**Returns**: `PaginatedResult<Note>` (same structure as listNotes)

**Throws**:
- `ValidationError`: If invalid pagination parameters
- `DatabaseError`: If FTS5 query fails

**Side Effects**: None (read-only)

**Example**:
```javascript
const results = searchByKeyword(db, 'roadmap', { page: 1, pageSize: 50 });
console.log(`Found ${results.totalCount} notes matching "roadmap"`);
```

---

### `searchByTags(db, tags, {matchAll = true, page = 1, pageSize = 50})`

Filter notes by tags with AND or OR logic.

**Parameters**:
- `db`: SQLite database instance
- `tags`: string[] (normalized tags)
- `matchAll`: boolean (default true = AND logic, false = OR logic)
- `page`: number (1-indexed)
- `pageSize`: number (1-200)

**Returns**: `PaginatedResult<Note>`

**Throws**:
- `ValidationError`: If invalid parameters
- `DatabaseError`: If JSON query fails

**Side Effects**: None (read-only)

**Example**:
```javascript
// AND logic: notes must have ALL tags
const results = searchByTags(db, ['work', 'important'], { matchAll: true });

// OR logic: notes can have ANY tag
const results2 = searchByTags(db, ['work', 'personal'], { matchAll: false });
```

---

### `searchCombined(db, keyword, tags, {page = 1, pageSize = 50})`

Combined search: keyword + tag filtering (tags use AND logic).

**Parameters**:
- `db`: SQLite database instance
- `keyword`: string (search term)
- `tags`: string[] (normalized tags)
- `page`: number (1-indexed)
- `pageSize`: number (1-200)

**Returns**: `PaginatedResult<Note>`

**Throws**:
- `ValidationError`: If invalid parameters
- `DatabaseError`: If query fails

**Side Effects**: None (read-only)

**Example**:
```javascript
const results = searchCombined(db, 'roadmap', ['work', 'q2']);
// Returns notes matching "roadmap" AND tagged with both "work" AND "q2"
```

---

### `normalizeTags(tags)`

Pure function to normalize tags (trim, lowercase, deduplicate).

**Parameters**:
- `tags`: string[]

**Returns**: string[] (normalized)

**Throws**: Never (pure function)

**Side Effects**: None (pure function)

**Example**:
```javascript
const normalized = normalizeTags([' Work ', 'IMPORTANT', 'work']);
// Returns: ['work', 'important']
```

---

## notes-ai-summary

**Purpose**: AI-powered note summarization with retry logic and error handling.

**Location**: `src/lib/notes-ai-summary/`

**Dependencies**: External AI service (OpenAI SDK)

**Exports**:

### `generateSummary(content, options = {})`

Generate AI summary for note content with retry logic.

**Parameters**:
- `content`: string (note content)
- `options`: object (optional)
  - `model`: string (default: 'gpt-4o-mini')
  - `maxTokens`: number (default: 150)
  - `temperature`: number (default: 0.3)
  - `timeout`: number (default: 30000ms)
  - `retries`: number (default: 3)

**Returns**: `Promise<SummaryResult>` object:
```typescript
{
  summary: string,
  modelVersion: string,
  generatedAt: string, // ISO 8601
  metadata: {
    tokensUsed: number,
    duration: number, // ms
    attemptCount: number
  }
}
```

**Throws**:
- `ValidationError`: If content too short (<50 chars per FR-015)
- `TimeoutError`: If all retries timeout (30s each per FR-015)
- `AIServiceError`: If AI service returns error after retries (per FR-014)

**Side Effects**: 
- Makes HTTP requests to OpenAI API
- Logs all attempts with timestamps and results (per FR-016)
- Implements exponential backoff between retries

**Example**:
```javascript
try {
  const result = await generateSummary(note.content);
  console.log('Summary:', result.summary);
  console.log('Model:', result.modelVersion);
} catch (error) {
  if (error instanceof TimeoutError) {
    console.error('Summary generation timed out after retries');
  } else if (error instanceof AIServiceError) {
    console.error('AI service error:', error.message);
  }
}
```

---

### `validateSummaryRequest(content)`

Pure function to validate if content is suitable for summarization.

**Parameters**:
- `content`: string

**Returns**: `ValidationResult` object:
```typescript
{
  valid: boolean,
  reason?: string // Present if invalid
}
```

**Throws**: Never (pure function)

**Side Effects**: None (pure function)

**Example**:
```javascript
const validation = validateSummaryRequest(note.content);
if (!validation.valid) {
  console.error('Cannot summarize:', validation.reason);
}
```

---

### `retryWithBackoff(fn, options = {})`

Utility for retrying async operations with exponential backoff.

**Parameters**:
- `fn`: async function to retry
- `options`: object (optional)
  - `retries`: number (default: 3)
  - `initialDelay`: number (default: 1000ms)
  - `maxDelay`: number (default: 10000ms)
  - `backoffFactor`: number (default: 2)

**Returns**: Promise resolving to fn's result

**Throws**: Last error after all retries exhausted

**Side Effects**: Executes fn multiple times with delays

**Example**:
```javascript
const result = await retryWithBackoff(
  async () => await callAIService(),
  { retries: 3, initialDelay: 1000 }
);
```

---

## Type Definitions

**Shared TypeScript/JSDoc types** (`src/lib/types.js`):

```javascript
/**
 * @typedef {Object} Note
 * @property {string} id - UUID v4
 * @property {string} title - 1-500 chars
 * @property {string} content - 1-100,000 chars
 * @property {string[]} tags - 0-20 tags, normalized
 * @property {string|null} summary - AI summary or null
 * @property {string|null} summaryModelVersion - AI model version
 * @property {string|null} summaryGeneratedAt - ISO 8601 timestamp
 * @property {string} createdAt - ISO 8601 timestamp
 * @property {string} updatedAt - ISO 8601 timestamp
 * @property {number} version - Optimistic locking version
 */

/**
 * @typedef {Object} PaginatedResult
 * @property {Note[]} notes - Array of notes
 * @property {PaginationMetadata} pagination - Pagination info
 */

/**
 * @typedef {Object} PaginationMetadata
 * @property {number} page - Current page (1-indexed)
 * @property {number} pageSize - Notes per page
 * @property {number} totalCount - Total matching notes
 * @property {number} totalPages - Total pages
 * @property {boolean} hasMore - More pages available
 */

/**
 * @typedef {Object} SummaryResult
 * @property {string} summary - 2-3 sentence summary
 * @property {string} modelVersion - AI model version
 * @property {string} generatedAt - ISO 8601 timestamp
 * @property {Object} metadata - Additional metadata
 */

/**
 * @typedef {Object} ValidationResult
 * @property {boolean} valid - Whether validation passed
 * @property {string[]} errors - Error messages (empty if valid)
 */
```

---

## Error Hierarchy

Custom error classes for clear error handling:

```javascript
class ValidationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
  }
}

class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
  }
}

class ConflictError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'ConflictError';
    this.details = details;
  }
}

class DatabaseError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'DatabaseError';
    this.cause = cause;
  }
}

class TimeoutError extends Error {
  constructor(message, attempts) {
    super(message);
    this.name = 'TimeoutError';
    this.attempts = attempts;
  }
}

class AIServiceError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'AIServiceError';
    this.cause = cause;
  }
}
```

---

## Testing Contracts

Each library must have corresponding tests validating these contracts:

**Unit Tests** (`tests/unit/`):
- Test all exported functions with valid/invalid inputs
- Verify pure functions produce consistent outputs
- No database or external service dependencies
- Example: `validateNote()` with various invalid inputs

**Integration Tests** (`tests/integration/`):
- Test with real SQLite database (in-memory)
- Verify database operations (CRUD, search, FTS)
- Test optimistic locking and concurrency
- Example: `createNote()` → `getNote()` → verify persisted

**Contract Tests** (`tests/contract/`):
- Verify AI service request/response format
- Mock external services (OpenAI)
- Test retry logic and timeout behavior
- Example: Mock OpenAI timeout → verify 3 retries with backoff

---

## Dependency Injection

All libraries accept dependencies as parameters (no global state):

**Database connection** (notes-core, notes-search):
```javascript
// ✅ Good: Dependency injected
export function createNote(db, data) { ... }

// ❌ Bad: Global database connection
const db = getGlobalDB();
export function createNote(data) { ... }
```

**AI client** (notes-ai-summary):
```javascript
// ✅ Good: Client injected or created with config
export function generateSummary(content, options) {
  const client = createAIClient(options);
  ...
}

// ❌ Bad: Global AI client
const aiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
export function generateSummary(content) { ... }
```

This enables testing with mocks and ensures libraries are reusable in different contexts.
