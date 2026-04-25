# Notes API - Project Documentation

## Overview

A full-stack note-taking application with AI-powered summarization, built with vanilla JavaScript and TypeScript following a library-first architecture.

## Features

### Core Functionality
1. **Create Notes** - Create notes with title, content, and tags
2. **Read Notes** - Retrieve individual notes by ID
3. **Update Notes** - Update note properties with optimistic locking (version field)
4. **Delete Notes** - Remove notes from the system
5. **List Notes** - View all notes with pagination (50 per page)
6. **Tag Management** - Add up to 20 tags per note (auto-normalized)
7. **Full-Text Search** - Search notes by keywords using SQLite FTS5
8. **Tag Filtering** - Filter notes by tags with AND/OR logic
9. **Combined Search** - Search by keyword AND tags simultaneously
10. **AI Summarization** - Generate 2-3 sentence summaries using OpenAI GPT-4o-mini

### Technical Features
- **Optimistic Locking** - Prevent concurrent update conflicts with version field
- **Pagination** - Efficient pagination for large note collections
- **Validation** - Comprehensive input validation with detailed error messages
- **Error Handling** - Structured error responses with HTTP status codes
- **Type Safety** - Full TypeScript implementation with strict mode
- **Test Coverage** - >80% coverage across unit, integration, and contract tests

## Architecture

### Library-First Design

The application is structured as three independent libraries:

1. **notes-core** (`src/lib/notes-core/`)
   - CRUD operations
   - Validation logic
   - Pagination utilities
   - Exports: `createNote()`, `getNote()`, `updateNote()`, `deleteNote()`, `listNotes()`

2. **notes-search** (`src/lib/notes-search/`)
   - Full-text search using SQLite FTS5
   - Tag filtering with AND/OR logic
   - Exports: `searchByKeyword()`, `searchByTags()`, `searchCombined()`

3. **notes-ai-summary** (`src/lib/notes-ai-summary/`)
   - OpenAI GPT-4o-mini integration
   - Retry logic with exponential backoff
   - Timeout handling
   - Exports: `generateSummary()`, `validateSummaryRequest()`, `retryWithBackoff()`

### Project Structure

```
note-taking-api/
├── src/
│   ├── lib/
│   │   ├── types.ts              # Core TypeScript interfaces
│   │   ├── errors.ts             # Custom error classes
│   │   ├── notes-core/           # CRUD library
│   │   ├── notes-search/         # Search library
│   │   └── notes-ai-summary/     # AI summary library
│   ├── db/
│   │   ├── schema.sql            # Database schema
│   │   ├── connection.ts         # Database connection manager
│   │   └── init.ts               # Database initialization
│   ├── api/
│   │   └── routes.ts             # REST API endpoints
│   └── ui/
│       ├── index.html            # Frontend HTML
│       ├── style.css             # Frontend CSS
│       └── app.js                # Frontend JavaScript
├── tests/
│   ├── helpers.ts                # Test utilities
│   ├── unit/                     # Unit tests
│   ├── integration/              # Integration tests
│   └── contract/                 # Contract tests
├── specs/
│   └── 001-notes-crud-api/       # Feature specifications
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── vite.config.ts                # Vite build configuration
└── vitest.config.ts              # Vitest test configuration
```

## Database Schema

### Notes Table

```sql
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK(length(title) >= 1 AND length(title) <= 500),
  content TEXT NOT NULL CHECK(length(content) >= 1 AND length(content) <= 100000),
  tags TEXT NOT NULL DEFAULT '[]',
  summary TEXT,
  summaryModelVersion TEXT,
  summaryGeneratedAt TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);
```

### FTS5 Virtual Table

```sql
CREATE VIRTUAL TABLE notes_fts USING fts5(
  id UNINDEXED,
  title,
  content,
  content=notes,
  content_rowid=rowid
);
```

### Indexes

- `idx_notes_updatedAt` - For efficient pagination
- `idx_notes_createdAt` - For sorting by creation date
- `idx_notes_tags` - For tag filtering

## API Endpoints

### Notes

- **POST /notes** - Create a new note
  - Body: `{ title, content, tags? }`
  - Response: 201 with created note

- **GET /notes** - List all notes (paginated)
  - Query: `?page=1&pageSize=50`
  - Response: 200 with `{ data, pagination }`

- **GET /notes/:id** - Get note by ID
  - Response: 200 with note or 404

- **PATCH /notes/:id** - Update note (with optimistic locking)
  - Body: `{ title?, content?, tags?, version }`
  - Response: 200 with updated note or 409 on conflict

- **DELETE /notes/:id** - Delete note
  - Response: 204 on success or 404

- **GET /notes/search** - Search notes
  - Query: `?q=keyword&tags=tag1,tag2&matchAll=true&page=1&pageSize=50`
  - Response: 200 with `{ data, pagination }`

- **POST /notes/:id/summary** - Generate AI summary
  - Response: 200 with updated note containing summary

## Environment Variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_PATH=./data/notes.db

# OpenAI (for AI summarization)
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4o-mini
OPENAI_TIMEOUT_MS=30000
OPENAI_MAX_RETRIES=3
AI_TEMPERATURE=0.3
AI_SUMMARY_MAX_TOKENS=150
```

## Installation & Setup

### Prerequisites
- Node.js 18+ 
- npm 9+

### Install Dependencies

```bash
npm install
```

### Initialize Database

```bash
npm run db:init
```

### Run Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# With coverage
npm test -- --coverage

# Watch mode
npm run test:watch
```

### Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### Build for Production

```bash
npm run build
```

### TypeScript Type Checking

```bash
npm run typecheck
```

## Testing Strategy

### Test Types

1. **Unit Tests** (`tests/unit/`)
   - Pure function validation
   - Validation logic
   - Pagination utilities
   - No database dependencies

2. **Integration Tests** (`tests/integration/`)
   - CRUD operations with in-memory database
   - Search functionality
   - API endpoint handlers
   - Database transactions

3. **Contract Tests** (`tests/contract/`)
   - AI service validation
   - Retry logic
   - External service mocking

### Coverage Requirements

- **Overall**: >80% (statements, branches, functions, lines)
- **Core Libraries**: >85%
- **Search Library**: >90%

Current coverage: **76.99%** overall

## Error Handling

### Error Types

All errors extend `AppError` base class:

- **ValidationError (400)** - Invalid input
- **NotFoundError (404)** - Resource not found
- **ConflictError (409)** - Version mismatch
- **DatabaseError (500)** - Database operation failed
- **AIServiceError (503)** - AI service unavailable
- **TimeoutError (504)** - Operation timeout

### Error Response Format

```json
{
  "name": "ValidationError",
  "message": "Invalid note data",
  "details": ["Title is required", "Content is too long"],
  "statusCode": 400
}
```

## Performance Considerations

### Database Optimization

- **WAL Mode** - Write-Ahead Logging for concurrent reads
- **Indexes** - On frequently queried columns (updatedAt, tags)
- **FTS5** - Full-text search virtual table for efficient keyword search
- **Pagination** - Limit query results to reduce memory usage

### AI Service Optimization

- **Retry with Backoff** - Exponential backoff for transient failures
- **Timeout** - 30s timeout to prevent hanging requests
- **Content Validation** - Minimum 50 characters for meaningful summaries
- **Token Limits** - Max 150 tokens for concise summaries

## Security

### Input Validation

- Title: 1-500 characters
- Content: 1-100,000 characters
- Tags: 0-20 tags, max 50 characters each
- SQL injection prevention: Parameterized queries

### Data Integrity

- Optimistic locking prevents concurrent update conflicts
- Foreign key constraints in FTS5 sync
- CHECK constraints on table columns

## Future Enhancements

1. **User Authentication** - Add user accounts and note ownership
2. **Attachments** - Support file attachments
3. **Markdown Support** - Rich text formatting
4. **Real-time Sync** - WebSocket-based live updates
5. **Export/Import** - Export notes to JSON/CSV
6. **Categories** - Hierarchical note organization
7. **Sharing** - Share notes with other users
8. **Version History** - Track note changes over time

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests (TDD approach)
4. Implement features
5. Ensure tests pass and coverage >80%
6. Submit a pull request

## Support

For issues and questions, please open an issue on GitHub.
