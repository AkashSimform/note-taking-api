# Quickstart: Notes API

**Date**: 2026-04-25  
**Feature**: [spec.md](spec.md)  
**Plan**: [plan.md](plan.md)

## 5-Minute Setup

Get the Notes API running locally in 5 minutes.

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Text editor or IDE
- (Optional) OpenAI API key for AI summarization feature

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Initialize database
npm run db:init

# 3. (Optional) Set OpenAI API key
export OPENAI_API_KEY="sk-..."

# 4. Start development server
npm run dev

# Server running at http://localhost:5173
```

### Verify Installation

```bash
# Create a test note
curl -X POST http://localhost:5173/api/v1/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Note","content":"Hello World","tags":["test"]}'

# List notes
curl http://localhost:5173/api/v1/notes

# Search notes
curl "http://localhost:5173/api/v1/notes/search?q=hello"
```

---

## Project Structure Overview

```
note-taking-api/
├── src/
│   ├── lib/                  # ⭐ Library-first: independent modules
│   │   ├── notes-core/       # CRUD operations
│   │   ├── notes-search/     # Search & filtering
│   │   └── notes-ai-summary/ # AI summarization
│   ├── db/                   # Database schema & migrations
│   ├── api/                  # REST API layer (thin)
│   └── ui/                   # Vanilla JS frontend
├── tests/
│   ├── unit/                 # Library unit tests
│   ├── integration/          # Database integration tests
│   └── contract/             # API contract tests
├── specs/001-notes-crud-api/ # ⭐ Specification documents
│   ├── spec.md               # Feature requirements
│   ├── plan.md               # Implementation plan
│   ├── data-model.md         # Database schema
│   └── contracts/            # API contracts
└── data/                     # SQLite database files
```

---

## Core Concepts

### Library-First Architecture

Every feature is implemented as an **independent library** before integration:

```javascript
// ✅ Libraries are self-contained and reusable
import { createNote, getNote } from './lib/notes-core';
import { searchByKeyword } from './lib/notes-search';
import { generateSummary } from './lib/notes-ai-summary';

// Libraries can be used standalone (no API required)
const note = createNote(db, { title: 'Test', content: 'Content' });
const results = searchByKeyword(db, 'test');
const summary = await generateSummary(note.content);
```

### Test-Driven Development (TDD)

**Non-negotiable workflow** per constitution:

1. **Write tests first** (define expected behavior)
2. **Run tests** (verify they fail)
3. **Implement** (make tests pass)
4. **Refactor** (improve code quality)

```bash
# TDD workflow
npm test -- --watch  # Watch mode for immediate feedback

# Test structure
tests/
├── unit/
│   ├── notes-core.test.js      # Pure function tests
│   └── notes-search.test.js
├── integration/
│   ├── notes-crud.test.js      # Real database tests
│   └── search.test.js
└── contract/
    └── api-spec.test.js         # API contract validation
```

### Functional Programming

Prefer **pure functions** over classes and mutable state:

```javascript
// ✅ Pure function - no side effects, predictable
export function validateNote(title, content, tags) {
  const errors = [];
  if (!title || title.length < 1) errors.push('Title required');
  return errors.length > 0 ? { valid: false, errors } : { valid: true };
}

// ✅ Immutable updates
export function updateNote(existingNote, changes) {
  return Object.freeze({
    ...existingNote,
    ...changes,
    updatedAt: new Date().toISOString()
  });
}
```

---

## Common Tasks

### Running Tests

```bash
# Run all tests
npm test

# Run specific test suite
npm test -- notes-core.test

# Run with coverage
npm test -- --coverage

# Watch mode (TDD)
npm test -- --watch
```

### Database Operations

```bash
# Initialize database (create tables)
npm run db:init

# Run migrations
npm run db:migrate

# Reset database (WARNING: deletes all data)
npm run db:reset

# Open SQLite CLI
sqlite3 data/notes.db
```

### Development

```bash
# Start dev server with HMR
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint

# Format code
npm run format
```

### Using Libraries Directly

```javascript
// Example: Using notes-core library
import Database from 'better-sqlite3';
import { createNote, getNote, listNotes } from './src/lib/notes-core';

const db = new Database('data/notes.db');

// Create note
const note = createNote(db, {
  title: 'My First Note',
  content: 'This is a test note',
  tags: ['test', 'example']
});

console.log('Created:', note.id);

// Get note
const retrieved = getNote(db, note.id);
console.log('Retrieved:', retrieved.title);

// List notes
const { notes, pagination } = listNotes(db, { page: 1, pageSize: 10 });
console.log(`Found ${pagination.totalCount} notes`);
```

---

## API Examples

### Create Note

```bash
curl -X POST http://localhost:5173/api/v1/notes \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Meeting Notes",
    "content": "Discussed Q2 roadmap with team",
    "tags": ["work", "meetings"]
  }'
```

### List Notes (Paginated)

```bash
curl "http://localhost:5173/api/v1/notes?page=1&pageSize=50"
```

### Update Note (Partial)

```bash
curl -X PATCH http://localhost:5173/api/v1/notes/{id} \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Title",
    "version": 1
  }'
```

### Search by Keyword

```bash
curl "http://localhost:5173/api/v1/notes/search?q=roadmap"
```

### Search by Tags (AND logic)

```bash
curl "http://localhost:5173/api/v1/notes/search?tags=work,important"
```

### Generate AI Summary

```bash
curl -X POST http://localhost:5173/api/v1/notes/{id}/summary \
  -H "Content-Type: application/json" \
  -d '{"force": false}'
```

### Delete Note

```bash
curl -X DELETE http://localhost:5173/api/v1/notes/{id}
```

---

## Configuration

### Environment Variables

Create `.env` file in project root:

```bash
# Database
DATABASE_PATH=./data/notes.db

# AI Summarization (optional)
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_MAX_TOKENS=150
OPENAI_TEMPERATURE=0.3
OPENAI_TIMEOUT=30000
OPENAI_RETRIES=3

# Server
PORT=5173
HOST=localhost
```

### Vite Configuration

See `vite.config.js` for build and dev server settings.

---

## Architecture Diagrams

### Library Dependencies

```
┌─────────────────┐
│   REST API      │  (Thin orchestration layer)
└────────┬────────┘
         │
    ┌────┴────┬─────────────┬─────────────┐
    │         │             │             │
┌───▼────┐ ┌──▼──────┐ ┌───▼─────────┐  │
│ notes- │ │ notes-  │ │ notes-ai-   │  │
│ core   │ │ search  │ │ summary     │  │
└───┬────┘ └──┬──────┘ └───┬─────────┘  │
    │         │             │             │
    │    ┌────▼────┐   ┌────▼────────┐   │
    │    │pagination│   │  OpenAI SDK │   │
    │    └─────────┘   └─────────────┘   │
    │                                     │
    └─────────────┬───────────────────────┘
                  │
            ┌─────▼──────┐
            │  SQLite DB │
            └────────────┘
```

### Request Flow

```
1. User → 2. REST API → 3. Library → 4. Database → 5. Response
   (UI)     (routes)      (logic)      (SQLite)      (JSON)
```

**Example: Create Note**
```
POST /notes
  ↓
api/handlers.createNote()
  ↓
notesCore.createNote(db, data)
  ↓
  ├─ validateNote(data)      [Pure function]
  ├─ normalizeTags(tags)     [Pure function]
  └─ db.insert(...)          [Side effect: database write]
  ↓
Return Note object
```

---

## Next Steps

### Implement User Story Priority Order

Follow spec.md priorities for incremental delivery:

1. **P1 - Basic Note Management** (MVP core)
   - CRUD operations
   - Validation
   - Database persistence

2. **P2 - Note Listing** (Complete basic experience)
   - Pagination
   - Sorting by updatedAt

3. **P3 - Tag Organization** (Enhanced categorization)
   - Tag CRUD
   - Tag normalization

4. **P4 - Search** (Discoverability)
   - Keyword search (FTS5)
   - Tag filtering (AND logic)
   - Combined search

5. **P5 - AI Summarization** (Value-add)
   - OpenAI integration
   - Retry logic
   - Error handling

### TDD Approach

For each priority:
1. Write tests for acceptance scenarios (from spec.md)
2. Verify tests fail
3. Implement library functions
4. Make tests pass
5. Refactor and optimize
6. Move to next priority

### Documentation

- API docs: See `contracts/openapi.yaml`
- Library contracts: See `contracts/libraries.md`
- Data model: See `data-model.md`
- Research decisions: See `research.md`

---

## Troubleshooting

### Database Issues

**Problem**: `SQLITE_ERROR: no such table: notes`
**Solution**: Run `npm run db:init` to create tables

**Problem**: `SQLITE_BUSY: database is locked`
**Solution**: Close other connections or use WAL mode (enabled by default)

### AI Summarization Issues

**Problem**: `AIServiceError: 401 Unauthorized`
**Solution**: Set valid `OPENAI_API_KEY` in `.env`

**Problem**: `TimeoutError: Request timed out after 3 retries`
**Solution**: Check network connection, increase timeout, or try again later

### Test Failures

**Problem**: Tests fail with "version mismatch"
**Solution**: Database state from previous test; ensure `beforeEach` resets DB

**Problem**: Integration tests slow
**Solution**: Use in-memory database (`:memory:`) for tests

---

## Getting Help

- **Specification**: Read `specs/001-notes-crud-api/spec.md` for requirements
- **Constitution**: See `.specify/memory/constitution.md` for principles
- **API Reference**: See `specs/001-notes-crud-api/contracts/openapi.yaml`
- **Library Contracts**: See `specs/001-notes-crud-api/contracts/libraries.md`

---

## Performance Expectations

Based on technical constraints in `plan.md`:

| Operation | Target | Notes |
|-----------|--------|-------|
| Create note | <500ms | With validation + DB insert |
| Get note by ID | <50ms | Single SELECT query |
| List 50 notes | <500ms | With pagination |
| Search 10k notes | <2s | FTS5 indexed |
| AI summary | <30s | With retries, 95% success rate |
| Concurrent writes | 10-20 | Without corruption |

---

## Constitution Compliance

This project follows 8 core principles:

1. ✅ **Library-First**: Features as independent libraries
2. ✅ **TDD**: Tests before implementation (non-negotiable)
3. ✅ **Functional**: Pure functions, immutability
4. ✅ **API-First**: OpenAPI contracts defined
5. ✅ **Simplicity**: Minimal dependencies, YAGNI
6. ✅ **Integration Testing**: Real SQLite, mocked AI
7. ✅ **Spec as Truth**: All code traces to spec.md
8. ✅ **AI Control**: Retry logic, logging, fallbacks

See `.specify/memory/constitution.md` for details.
