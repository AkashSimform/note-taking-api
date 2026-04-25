# Research: Notes API

**Date**: 2026-04-25  
**Feature**: [spec.md](spec.md)  
**Plan**: [plan.md](plan.md)

## Research Areas

### 1. SQLite Driver Selection for Node.js + Browser Compatibility

**Decision**: Use **better-sqlite3** for Node.js backend with in-memory SQLite

**Rationale**:
- **better-sqlite3**: Synchronous API, simpler to use, better performance for server-side operations, native C++ binding
- **sql.js**: WASM-based, runs in browser but slower and limited features
- Since we're building a local-first web app with API layer, better-sqlite3 on backend with API access from frontend is simpler and faster
- For true browser-only deployment, sql.js would be required, but that's not the current requirement

**Alternatives considered**:
- **sql.js**: Pure JS/WASM, browser-compatible, but slower performance and limited SQLite features
- **node-sqlite3**: Async API adds complexity; better-sqlite3's sync API is simpler for TDD
- **PostgreSQL/MySQL**: Overkill for local-first single-user application; adds installation complexity

**Implementation notes**:
- Use better-sqlite3 v9.x
- Database file location: `./data/notes.db` (configurable via env)
- In-memory database (`:memory:`) for tests
- Enable WAL mode for better concurrent performance

---

### 2. AI Summarization Provider Selection

**Decision**: Use **OpenAI GPT-4o-mini** for summarization

**Rationale**:
- **Cost-effective**: GPT-4o-mini is ~90% cheaper than GPT-4 while maintaining quality for summarization tasks
- **Speed**: Average 1-2 second response time for 2-3 sentence summaries
- **Reliability**: OpenAI has 99.9% uptime SLA
- **Developer experience**: Well-documented SDK, straightforward API
- **Flexibility**: Easy to swap providers via adapter pattern if needed

**Alternatives considered**:
- **GPT-4 Turbo**: Higher quality but 10x more expensive; overkill for simple summarization
- **Anthropic Claude 3 Haiku**: Similar cost/performance but less mature ecosystem
- **Local models (Ollama, Llama)**: No external costs but requires local GPU, complex setup, lower quality

**Implementation notes**:
- Use OpenAI SDK v4.x
- Model: `gpt-4o-mini`
- Max tokens: 150 (enough for 2-3 sentences)
- Temperature: 0.3 (balance creativity and consistency)
- System prompt: "Summarize the following note in 2-3 concise sentences, preserving key information and intent."
- Store API key in environment variable `OPENAI_API_KEY`
- Implement retry with exponential backoff (30s timeout, 3 retries per FR-014/FR-015)
- Log all requests with model version for auditing (FR-016)

---

### 3. Testing Strategy with SQLite and AI Services

**Decision**: Three-tier testing approach aligned with constitution principles

**Rationale**:
- **Unit tests**: Test pure functions in libraries with no I/O (fast, isolated)
- **Integration tests**: Use real SQLite in-memory databases (fast, realistic)
- **Contract tests**: Validate API contracts with mocked AI (cost-effective)

**Test environment setup**:

**Unit Tests (Vitest)**:
- Test pure functions in `notes-core/validation.js`, `notes-search/pagination.js`
- No database or external dependencies
- Fast execution (<100ms total)
- Example: `validateNoteTitle(title)` → returns validation result

**Integration Tests (Vitest + better-sqlite3)**:
- Use fresh in-memory SQLite database per test suite
- Apply schema migrations before each test
- Test full CRUD workflows with real SQL queries
- Verify optimistic locking and concurrency handling
- Example: Create note → Retrieve note → Update note → Verify changes persisted

**Contract Tests (Vitest + nock/msw)**:
- Mock AI service responses with realistic payloads
- Verify timeout and retry behavior (30s, 3 retries)
- Validate error handling for AI failures
- Test FR-014 to FR-016 compliance
- Example: Mock OpenAI timeout → Verify retry logic → Verify logged attempts

**Mock justification** (Principle VI):
- AI service mocked due to cost (each test would incur API charges)
- Contract tests verify request format matches OpenAI API spec
- Manual testing with real AI service required before release

---

### 4. Vite Configuration for Library-First Architecture

**Decision**: Configure Vite with library mode support and multiple entry points

**Rationale**:
- Vite supports building libraries with ESM/CJS/UMD formats
- Can define multiple entry points for each library
- Fast HMR for development
- Tree-shaking for minimal bundle size

**Configuration approach**:

```javascript
// vite.config.js
export default {
  build: {
    lib: {
      entry: {
        'notes-core': './src/lib/notes-core/index.js',
        'notes-search': './src/lib/notes-search/index.js',
        'notes-ai-summary': './src/lib/notes-ai-summary/index.js'
      },
      formats: ['es', 'cjs']
    },
    rollupOptions: {
      external: ['better-sqlite3', 'openai'], // Don't bundle node modules
      output: {
        exports: 'named'
      }
    }
  },
  test: {
    globals: true,
    environment: 'node', // Libraries run in Node.js
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      threshold: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80
      }
    }
  }
}
```

**Benefits**:
- Each library can be imported independently
- Tree-shaking removes unused code
- Test coverage enforced at 80% minimum
- Fast development with HMR

---

### 5. Pagination and Search Best Practices

**Decision**: Offset-based pagination with database indexes

**Rationale**:
- Simpler than cursor-based pagination for small-to-medium datasets
- SQLite LIMIT/OFFSET performs well with proper indexes
- Default page size 50, max 200 aligns with performance goals

**Database indexes** (defined in `schema.sql`):
```sql
-- Primary index on updated_at for default sort
CREATE INDEX idx_notes_updated_at ON notes(updated_at DESC);

-- Full-text search index for title and content
CREATE VIRTUAL TABLE notes_fts USING fts5(
  title, 
  content, 
  content='notes', 
  content_rowid='id'
);

-- Tags stored as JSON array; use json_each for tag queries
CREATE INDEX idx_notes_tags ON notes(tags);
```

**Search implementation**:
- **Keyword search**: Use SQLite FTS5 for fast full-text search on title+content
- **Tag search (AND logic)**: Use JSON functions with optimized queries
- **Combined search**: Apply FTS5 filter first, then tag filter (most selective first)
- **Pagination**: Add LIMIT/OFFSET to all queries; return total count via COUNT(*) OVER()

**Performance expectations**:
- Keyword search: <100ms for 10k notes (FTS5 indexed)
- Tag filter: <200ms for 10k notes (JSON index scan)
- Combined search: <500ms for 10k notes
- Pagination overhead: <10ms per page

---

### 6. Functional Programming Patterns in JavaScript

**Decision**: Adopt FP principles with pragmatic JavaScript idioms

**Rationale**:
- Pure functions for business logic (easier to test, reason about)
- Immutable data patterns (use `Object.freeze()`, spread operators)
- Avoid classes where functions suffice
- Use function composition for complex operations

**Patterns to apply**:

**Pure functions** (no side effects):
```javascript
// ✅ Pure function - same input always produces same output
export function validateNote(title, content, tags) {
  const errors = [];
  if (!title || title.length < 1) errors.push('Title required');
  if (title.length > 500) errors.push('Title too long');
  if (!content || content.length < 1) errors.push('Content required');
  if (content.length > 100000) errors.push('Content too long');
  if (tags && tags.length > 20) errors.push('Too many tags');
  return errors.length > 0 ? { valid: false, errors } : { valid: true };
}
```

**Immutable updates**:
```javascript
// ✅ Return new object, don't mutate input
export function updateNote(existingNote, updates) {
  return Object.freeze({
    ...existingNote,
    ...updates,
    updatedAt: new Date().toISOString()
  });
}
```

**Function composition**:
```javascript
// ✅ Compose functions for readability
const normalize = (str) => str.trim().toLowerCase();
const dedupe = (arr) => [...new Set(arr)];
const normalizeTags = (tags) => dedupe(tags.map(normalize));
```

**Justified mutable state**:
- Database connection pool (managed by better-sqlite3)
- AI client instance (managed by OpenAI SDK)
- Transactional writes (handled by SQLite's ACID guarantees)

---

## Summary

All critical technical decisions have been made:

1. **SQLite driver**: better-sqlite3 (performance + simplicity)
2. **AI provider**: OpenAI GPT-4o-mini (cost + quality balance)
3. **Testing approach**: 3-tier (unit/integration/contract) with real SQLite, mocked AI
4. **Build tool**: Vite with library mode + multi-entry configuration
5. **Search/pagination**: FTS5 + offset pagination with indexes
6. **FP patterns**: Pure functions, immutability, justified mutable state

No NEEDS CLARIFICATION items remain. Ready for Phase 1 design artifacts.
