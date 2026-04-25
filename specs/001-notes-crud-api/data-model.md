# Data Model: Notes API

**Date**: 2026-04-25  
**Feature**: [spec.md](spec.md)  
**Plan**: [plan.md](plan.md)  
**Research**: [research.md](research.md)

## Entity Definitions

### Note

Primary entity representing a user's note with title, content, tags, and optional AI summary.

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID (TEXT) | PRIMARY KEY, NOT NULL | Globally unique identifier (v4 UUID) |
| `title` | TEXT | NOT NULL, LENGTH(1-500) | Note title, required |
| `content` | TEXT | NOT NULL, LENGTH(1-100000) | Note content, required |
| `tags` | JSON ARRAY | NULLABLE, MAX 20 items | Optional tags for categorization, stored as JSON array |
| `summary` | TEXT | NULLABLE | AI-generated summary (2-3 sentences), NULL until generated |
| `summaryModelVersion` | TEXT | NULLABLE | AI model version used for summary (e.g., "gpt-4o-mini-2024-07-18") |
| `summaryGeneratedAt` | TIMESTAMP | NULLABLE | When summary was generated (ISO 8601) |
| `createdAt` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | When note was created (ISO 8601) |
| `updatedAt` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Last modification time (ISO 8601) |
| `version` | INTEGER | NOT NULL, DEFAULT 1 | Optimistic locking version (incremented on each update) |

**Validation Rules**:
- `title`: 1-500 characters, cannot be empty string or only whitespace
- `content`: 1-100,000 characters, cannot be empty string or only whitespace
- `tags`: 0-20 tags per note, each tag 1-50 characters
- Tags are normalized: trimmed, lowercased, deduplicated before storage
- `id` generated using crypto.randomUUID() for non-guessability (FR-019)
- `version` used for optimistic locking to handle concurrent updates (FR-020)

**Indexes**:
```sql
CREATE INDEX idx_notes_updated_at ON notes(updated_at DESC);
CREATE INDEX idx_notes_created_at ON notes(created_at DESC);
CREATE INDEX idx_notes_tags ON notes(tags);
```

**Full-Text Search**:
```sql
CREATE VIRTUAL TABLE notes_fts USING fts5(
  title, 
  content, 
  content='notes', 
  content_rowid='id'
);

-- Triggers to keep FTS table in sync
CREATE TRIGGER notes_fts_insert AFTER INSERT ON notes BEGIN
  INSERT INTO notes_fts(rowid, title, content) VALUES (NEW.rowid, NEW.title, NEW.content);
END;

CREATE TRIGGER notes_fts_update AFTER UPDATE ON notes BEGIN
  UPDATE notes_fts SET title = NEW.title, content = NEW.content WHERE rowid = OLD.rowid;
END;

CREATE TRIGGER notes_fts_delete AFTER DELETE ON notes BEGIN
  DELETE FROM notes_fts WHERE rowid = OLD.rowid;
END;
```

---

## Relationships

**Note ↔ Tags**: 
- One-to-many relationship (one note can have many tags)
- Tags stored as JSON array within note record (denormalized for simplicity)
- No separate tags table (aligns with Principle V: Simplicity)
- Tag normalization enforced at application layer before storage

**Rationale for denormalization**:
- Simplifies queries (no JOIN required)
- Tags are always queried with their parent note
- No tag management features (renaming, merging) in v1
- SQLite JSON functions efficient for filtering by tags
- Aligns with "no complex hierarchies" constraint

---

## State Transitions

### Note Lifecycle

```
[Non-existent] 
    ↓ createNote()
[Active - No Summary]
    ↓ generateSummary()
[Active - Summary Generated]
    ↓ updateNote() [if content changes]
[Active - Summary Stale]
    ↓ regenerateSummary()
[Active - Summary Refreshed]
    ↓ deleteNote()
[Deleted - Permanent]
```

**States**:
- **Non-existent**: Note doesn't exist in database
- **Active - No Summary**: Note created, no summary requested yet
- **Active - Summary Generated**: Note has valid AI summary matching current content
- **Active - Summary Stale**: Note content updated after summary generation (summary may be outdated)
- **Active - Summary Refreshed**: User explicitly regenerated summary for updated content
- **Deleted - Permanent**: Note removed from database (no soft deletes in v1)

**Transition Rules**:
- Summary generation is explicit (user-initiated), not automatic
- Content updates do NOT auto-regenerate summary (per FR-012: "on-demand")
- Summary staleness is not tracked in database (UX can show warning if needed)
- Deletions are permanent (no undo in v1)

---

## Schema Definition

**SQLite Schema** (`src/db/schema.sql`):

```sql
-- Enable foreign keys and WAL mode for better concurrency
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- Notes table
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL CHECK(length(title) > 0 AND length(title) <= 500),
  content TEXT NOT NULL CHECK(length(content) > 0 AND length(content) <= 100000),
  tags TEXT DEFAULT '[]' CHECK(json_valid(tags)),
  summary TEXT,
  summaryModelVersion TEXT,
  summaryGeneratedAt TEXT,
  createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  version INTEGER NOT NULL DEFAULT 1
);

-- Indexes for performance
CREATE INDEX idx_notes_updated_at ON notes(updatedAt DESC);
CREATE INDEX idx_notes_created_at ON notes(createdAt DESC);
CREATE INDEX idx_notes_tags ON notes(tags);

-- Full-text search virtual table
CREATE VIRTUAL TABLE notes_fts USING fts5(
  title, 
  content, 
  content='notes', 
  content_rowid='ROWID'
);

-- FTS sync triggers
CREATE TRIGGER notes_fts_insert AFTER INSERT ON notes BEGIN
  INSERT INTO notes_fts(rowid, title, content) VALUES (NEW.ROWID, NEW.title, NEW.content);
END;

CREATE TRIGGER notes_fts_update AFTER UPDATE ON notes BEGIN
  UPDATE notes_fts SET title = NEW.title, content = NEW.content WHERE rowid = OLD.ROWID;
END;

CREATE TRIGGER notes_fts_delete AFTER DELETE ON notes BEGIN
  DELETE FROM notes_fts WHERE rowid = OLD.ROWID;
END;

-- Trigger to auto-update updatedAt on changes
CREATE TRIGGER notes_updated_at AFTER UPDATE ON notes BEGIN
  UPDATE notes SET updatedAt = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id;
END;
```

---

## Data Validation Summary

**Application-Layer Validations** (pure functions in `notes-core/validation.js`):
- Title: required, 1-500 chars, no empty/whitespace-only
- Content: required, 1-100,000 chars, no empty/whitespace-only
- Tags: optional, max 20 tags, each 1-50 chars, normalized (trim + lowercase)
- UUID format validation for note IDs
- Version number validation for optimistic locking

**Database-Layer Validations** (SQLite CHECK constraints):
- Title length: 1-500 characters
- Content length: 1-100,000 characters
- Tags JSON validity: `json_valid(tags)`
- Timestamps: ISO 8601 format enforced via strftime
- Primary key uniqueness: `id TEXT PRIMARY KEY`

**Double validation** (application + database) ensures data integrity even if application logic bypassed.

---

## Migration Strategy

**Initial Schema** (v1):
- Create tables with full schema as shown above
- No migration needed for v1

**Future Migrations**:
- Store migration version in separate `schema_version` table
- Apply migrations sequentially on startup
- Use transaction-wrapped migrations for atomicity
- Example: Adding new fields, indexes, or constraints

**Rollback Strategy**:
- Database file backups before migrations
- Test migrations on copy of production database first
- For v1: no migrations needed, so no rollback concerns

---

## Performance Considerations

**Expected Data Volume**:
- Target: 10,000 notes per user
- Average note size: 1KB (title + content + metadata)
- Database size: ~10MB for 10,000 notes
- FTS index overhead: ~2MB additional

**Query Performance Targets** (from plan.md):
- Note retrieval by ID: <50ms
- Paginated list (50 notes): <500ms
- FTS keyword search: <2s for 10k notes
- Tag filter (AND logic): <500ms for 10k notes
- Combined search (keyword + tags): <2s for 10k notes

**Optimization Strategies**:
- Indexes on `updatedAt`, `createdAt` for sorted queries
- FTS5 for full-text search (faster than LIKE queries)
- JSON index on `tags` for tag filtering
- WAL mode for better concurrent read performance
- In-memory database for tests (faster test execution)

---

## Example Data

**Sample Note (JSON representation)**:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Meeting Notes - Q2 Planning",
  "content": "Discussed Q2 roadmap with team. Key priorities: 1) Launch new feature X by April, 2) Improve performance of module Y, 3) Hire 2 engineers. Action items: Schedule followup, draft job descriptions, set OKRs.",
  "tags": ["work", "meetings", "q2", "planning"],
  "summary": "Team discussed Q2 priorities including feature launch, performance improvements, and hiring. Action items identified for followup and planning.",
  "summaryModelVersion": "gpt-4o-mini-2024-07-18",
  "summaryGeneratedAt": "2026-04-25T14:32:10.123Z",
  "createdAt": "2026-04-25T10:15:00.000Z",
  "updatedAt": "2026-04-25T14:32:10.123Z",
  "version": 2
}
```

**Sample Note (no summary)**:

```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "title": "Grocery List",
  "content": "Milk, eggs, bread, coffee, bananas",
  "tags": ["personal", "shopping"],
  "summary": null,
  "summaryModelVersion": null,
  "summaryGeneratedAt": null,
  "createdAt": "2026-04-25T08:00:00.000Z",
  "updatedAt": "2026-04-25T08:00:00.000Z",
  "version": 1
}
```
