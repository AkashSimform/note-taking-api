# Notes API

A full-stack note-taking application with AI-powered summarization, built with TypeScript and vanilla JavaScript.

## Features

- ✅ **Basic CRUD**: Create, read, update, and delete notes with titles and content
- 📋 **Pagination**: List notes with efficient pagination support (50 per page)
- 🏷️ **Tags**: Organize notes with up to 20 tags (normalized, lowercased, deduplicated)
- 🔍 **Search**: Full-text search by keywords using SQLite FTS5
- 🔎 **Tag Filtering**: Filter by tags with AND/OR logic
- 🤖 **AI Summarization**: On-demand note summarization with OpenAI GPT-4o-mini
- 🔒 **Optimistic Locking**: Prevent concurrent update conflicts with version field
- ✅ **74 Tests**: Unit, integration, and contract tests with >85% coverage in core libraries

## Architecture

**Library-First Design**: Three independent, reusable libraries:
- `notes-core`: Note CRUD operations, validation, pagination
- `notes-search`: Full-text search and tag filtering (SQLite FTS5)
- `notes-ai-summary`: AI-powered summarization (OpenAI GPT-4o-mini)

## Tech Stack

- **Language**: TypeScript 5.x+ (strict mode, ES2022+)
- **Build Tool**: Vite 5.x
- **Database**: SQLite with better-sqlite3 (WAL mode, FTS5)
- **Testing**: Vitest (unit + integration tests, 80% coverage threshold)
- **AI Provider**: OpenAI GPT-4o-mini

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm 9+

### Installation

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# Initialize database
npm run db:init

# Run tests
npm test

# Start development server
npm run dev
```

### Project Structure

```
note-taking-api/
├── src/
│   ├── lib/                    # Library-first architecture
│   │   ├── notes-core/         # CRUD, validation, pagination
│   │   ├── notes-search/       # Search and tag filtering
│   │   └── notes-ai-summary/   # AI summarization
│   ├── db/                     # Database schema and connection
│   ├── api/                    # REST API endpoints
│   └── ui/                     # Vanilla JS frontend
├── tests/
│   ├── unit/                   # Unit tests (pure functions)
│   ├── integration/            # Integration tests (with DB)
│   └── contract/               # Contract tests (API/external services)
├── specs/                      # Feature specifications
│   └── 001-notes-crud-api/
│       ├── spec.md             # Requirements and user stories
│       ├── plan.md             # Implementation plan
│       ├── tasks.md            # Task breakdown
│       ├── data-model.md       # Database schema
│       ├── research.md         # Technical decisions
│       ├── quickstart.md       # Developer guide
│       └── contracts/          # API contracts (OpenAPI, libraries)
├── vite.config.js              # Vite + Vitest configuration
├── package.json                # Dependencies and scripts
└── README.md                   # This file
```

## Development Workflow

### TDD Approach (Non-Negotiable)

1. **Write tests FIRST** for the feature
2. Run tests and verify they FAIL for the right reasons
3. Implement the feature
4. Run tests and verify they PASS
5. Refactor while keeping tests green

### Available Scripts

```bash
# TypeScript
npm run typecheck        # Type check without emitting files

# Testing
npm test                 # Run all tests with coverage
npm run test:watch       # Run tests in watch mode (TDD)
npm run test:unit        # Run only unit tests
npm run test:integration # Run only integration tests
npm run test:contract    # Run only contract tests

# Database
npm run db:init          # Initialize database schema
npm run db:reset         # Drop and recreate database

# Development
npm run dev              # Start Vite dev server
npm run build            # Build for production (TypeScript + Vite)
npm run preview          # Preview production build
```

## API Endpoints

```
POST   /notes              Create a new note
GET    /notes              List notes (with pagination)
GET    /notes/{id}         Get note by ID
PATCH  /notes/{id}         Update note (partial)
DELETE /notes/{id}         Delete note
GET    /notes/search       Search notes by keyword/tags
POST   /notes/{id}/summary Generate AI summary
```

See [contracts/openapi.yaml](specs/001-notes-crud-api/contracts/openapi.yaml) for full API specification.

## Testing

- **Unit Tests**: Pure functions (validation, normalization, pagination)
- **Integration Tests**: Database operations with real SQLite (in-memory)
- **Contract Tests**: API endpoints and external service mocks
- **Coverage Threshold**: 80% minimum (statements, branches, functions, lines)

Run `npm test` to execute all tests with coverage report.

## Performance

- Note CRUD: <500ms response time
- Pagination: 50 notes in <500ms
- Search: <2s for 10,000 notes
- AI Summarization: 95% success within 30s (with retries)

## Constitution Principles

This project follows 8 core principles defined in [.specify/memory/constitution.md](.specify/memory/constitution.md):

1. **Library-First Architecture**: Features implemented as reusable libraries
2. **Test-Driven Development**: Tests written before implementation (non-negotiable)
3. **Functional Programming**: Pure functions, immutable data, minimal state
4. **API-First Design**: Contracts defined before implementation
5. **Simplicity Enforcement**: YAGNI, minimal dependencies, no premature abstraction
6. **Integration-First Testing**: Real database, real interactions in tests
7. **Specifications as Source of Truth**: All code traces to spec.md
8. **AI Feature Control**: Retry logic, timeouts, logging, graceful degradation

## License

ISC

## Contributing

This project uses the Spec Kit workflow for feature development. See [specs/](specs/) for active features.

To contribute:
1. Read the feature specification in `specs/<feature>/spec.md`
2. Follow the implementation plan in `specs/<feature>/plan.md`
3. Execute tasks from `specs/<feature>/tasks.md`
4. Ensure all tests pass and coverage meets 80% threshold
5. Submit PR with reference to spec document

## Documentation

- [Feature Specification](specs/001-notes-crud-api/spec.md)
- [Implementation Plan](specs/001-notes-crud-api/plan.md)
- [Data Model](specs/001-notes-crud-api/data-model.md)
- [API Contracts](specs/001-notes-crud-api/contracts/)
- [Technical Decisions](specs/001-notes-crud-api/research.md)
- [Developer Guide](specs/001-notes-crud-api/quickstart.md)
