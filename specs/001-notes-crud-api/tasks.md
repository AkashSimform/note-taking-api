# Tasks: Notes API

**Input**: Design documents from `specs/001-notes-crud-api/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Per constitution Principle II (TDD - NON-NEGOTIABLE), all tasks MUST include corresponding test tasks. Tests are written FIRST, approved, verified to fail, then implementation follows.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Based on plan.md structure:
- **Libraries**: `src/lib/{notes-core,notes-search,notes-ai-summary}/`
- **Database**: `src/db/`
- **API**: `src/api/`
- **UI**: `src/ui/`
- **Tests**: `tests/{unit,integration,contract}/`
- **Config**: `vite.config.ts`, `tsconfig.tson`, `package.tson`, `.env`

**Language**: TypeScript 5.x+ with strict mode enabled

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Initialize Node.ts project with package.tson and configure npm scripts
- [x] T002 [P] Install core dependencies: Vite 5.x, Vitest, better-sqlite3 v9.x, TypeScript 5.x+
- [x] T003 [P] Create project directory structure per plan.md (src/lib/, src/db/, src/api/, tests/)
- [x] T004 [P] Configure Vite in vite.config.ts with library mode for multi-entry points
- [x] T005 [P] Configure Vitest in vite.config.ts with coverage thresholds (80% minimum)
- [x] T006 [P] Create .gitignore file (node_modules/, data/, .env, coverage/, dist/)
- [x] T007 [P] Create README.md with project overview and setup instructions
- [x] T008 [P] Create .env.example template with required environment variables
- [x] T008b [P] Create tsconfig.tson with strict mode enabled

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete
x] T009 Create SQLite schema in src/db/schema.sql with Note table, indexes, FTS5, and triggers per data-model.md
- [x] T010 [P] Create database connection manager in src/db/connection.ts with WAL mode enabled
- [x] T011 [P] Create database initialization script src/db/init.ts to apply schema
- [x] T012 [P] Add npm script "db:init" to run database initialization (using tsx for TypeScript)
- [x] T013 [P] Create TypeScript type definitions in src/lib/types.ts (Note, PaginatedResult, ValidationResult, SummaryResult)
- [x] T014 [P] Create custom error classes in src/lib/errors.ts (ValidationError, NotFoundError, ConflictError, DatabaseError, TimeoutError, AIServiceError)
- [x] T015 [P] Create basic test utilities in tests/helpers.ts (createTestDB, resetDB, mockAIService)
- [x] T015 [P] Create basic test utilities in tests/helpers.ts (createTestDB, resetDB, mockAIService)
- [x] T016 Verify database schema by running init script and inspecting tables with sqlite3 CLI

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Basic Note Management (Priority: P1) 🎯 MVP

**Goal**: Enable CRUD operations for notes (create, read, update, delete)

**Independent Test**: Create note → Retrieve note → Update note → Delete note

### Tests for User Story 1 (MANDATORY - TDD Non-Negotiable) ⚠️

> **CRITICAL: These tests MUST be written FIRST and approved before ANY implementation begins. Verify they FAIL for the right reasons.**

- [x] T017 [P] [US1] Write unit test for validateNote() in tests/unit/notes-core.test.ts - test title validation (required, 1-500 chars)
- [x] T018 [P] [US1] Write unit test for validateNote() - test content validation (required, 1-100k chars)
- [x] T019 [P] [US1] Write unit test for validateNote() - test tags validation (0-20 tags, 1-50 chars each)
- [x] T020 [P] [US1] Write integration test for createNote() in tests/integration/notes-crud.test.ts - verify note created with UUID and timestamps
- [x] T021 [P] [US1] Write integration test for getNote() - verify note retrieval by ID returns correct data
- [x] T022 [P] [US1] Write integration test for updateNote() - verify partial update (title only) persists changes
- [x] T023 [P] [US1] Write integration test for updateNote() - verify optimistic locking with version field
- [x] T024 [P] [US1] Write integration test for deleteNote() - verify note removed from database
- [x] T025 [P] [US1] Write integration test for createNote() - verify validation error for missing title
- [x] T026 [P] [US1] Write integration test for updateNote() - verify NotFoundError for non-existent note
- [x] T027 Run all US1 tests and verify they FAIL (no implementation yet) - document failure reasons

### Implementation for User Story 1

- [x] T028 [P] [US1] Implement validateNote() pure function in src/lib/notes-core/validation.ts
- [x] T029 [US1] Implement createNote(db, {title, content, tags}) in src/lib/notes-core/note-service.ts
- [x] T030 [US1] Implement getNote(db, id) in src/lib/notes-core/note-service.ts
- [x] T031 [US1] Implement updateNote(db, id, {updates, version}) in src/lib/notes-core/note-service.ts with optimistic locking
- [x] T032 [US1] Implement deleteNote(db, id) in src/lib/notes-core/note-service.ts
- [x] T033 [US1] Create public API exports in src/lib/notes-core/index.ts
- [x] T034 Run all US1 tests and verify they PASS - refactor if needed while keeping tests green

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Note Listing and Retrieval (Priority: P2)

**Goal**: List notes with pagination and retrieve individual notes

**Independent Test**: Create multiple notes → List with pagination → Verify correct metadata

### Tests for User Story 2 (MANDATORY - TDD Non-Negotiable) ⚠️

> **CRITICAL: These tests MUST be written FIRST and approved before ANY implementation begins. Verify they FAIL for the right reasons.**

- [x] T035 [P] [US2] Write unit test for pagination logic in tests/unit/notes-core.test.ts - test page calculation (page 1, page 2, totalPages)
- [x] T036 [P] [US2] Write integration test for listNotes() in tests/integration/notes-crud.test.ts - verify default pagination (page 1, pageSize 50)
- [x] T037 [P] [US2] Write integration test for listNotes() - verify custom page size (100 notes, max 200)
- [x] T038 [P] [US2] Write integration test for listNotes() - verify pagination metadata (totalCount, hasMore, totalPages)
- [x] T039 [P] [US2] Write integration test for listNotes() - verify notes sorted by updatedAt DESC
- [x] T040 [P] [US2] Write integration test for listNotes() - verify empty list returns success with totalCount 0
- [x] T041 [P] [US2] Write integration test for listNotes() - verify page 2 returns correct offset (notes 51-100)
- [x] T042 Run all US2 tests and verify they FAIL (no implementation yet) - document failure reasons

### Implementation for User Story 2

- [x] T043 [P] [US2] Implement pagination helper functions in src/lib/notes-core/pagination.ts (calculateOffset, buildPaginationMetadata)
- [x] T044 [US2] Implement listNotes(db, {page, pageSize}) in src/lib/notes-core/note-service.ts with SQL query for pagination
- [x] T045 [US2] Update src/lib/notes-core/index.ts exports to include listNotes
- [x] T046 Run all US2 tests and verify they PASS - refactor if needed

**Checkpoint**: User Story 2 complete - basic note app fully functional (MVP = US1 + US2)

---

## Phase 5: User Story 3 - Tag Organization (Priority: P3)

**Goal**: Add, retrieve, and manage tags on notes

**Independent Test**: Create notes with tags → Verify tags stored → Update tags → Verify normalization

### Tests for User Story 3 (MANDATORY - TDD Non-Negotiable) ⚠️

> **CRITICAL: These tests MUST be written FIRST and approved before ANY implementation begins. Verify they FAIL for the right reasons.**

- [x] T047 [P] [US3] Write unit test for normalizeTags() in tests/unit/notes-core.test.ts - verify trim whitespace
- [x] T048 [P] [US3] Write unit test for normalizeTags() - verify lowercase conversion
- [x] T049 [P] [US3] Write unit test for normalizeTags() - verify duplicate removal
- [x] T050 [P] [US3] Write integration test for createNote() with tags in tests/integration/notes-crud.test.ts - verify tags stored as JSON array
- [x] T051 [P] [US3] Write integration test for getNote() - verify tags returned with note
- [x] T052 [P] [US3] Write integration test for updateNote() with tags - verify tag replacement (not merge)
- [x] T053 [P] [US3] Write integration test for updateNote() - verify removing tags (empty array or null)
- [x] T054 [P] [US3] Write integration test for tag validation - verify max 20 tags enforced
- [x] T055 [P] [US3] Write integration test for tag validation - verify tag length 1-50 chars enforced
- [x] T056 Run all US3 tests and verify they FAIL (no implementation yet) - document failure reasons

### Implementation for User Story 3

- [x] T057 [P] [US3] Implement normalizeTags(tags) pure function in src/lib/notes-core/validation.ts
- [x] T058 [US3] Update createNote() in src/lib/notes-core/note-service.ts to normalize and store tags as JSON
- [x] T059 [US3] Update updateNote() to handle tag updates (normalize, replace existing)
- [x] T060 [US3] Update validateNote() to enforce tag constraints (max 20, length 1-50)
- [x] T061 Run all US3 tests and verify they PASS - refactor if needed

**Checkpoint**: User Story 3 complete - notes can be organized with tags

---

## Phase 6: User Story 4 - Search by Keywords and Tags (Priority: P4)

**Goal**: Search notes by keyword (FTS5) and filter by tags (AND/OR logic)

**Independent Test**: Create notes with varied content/tags → Search by keyword → Filter by tags → Verify results

### Tests for User Story 4 (MANDATORY - TDD Non-Negotiable) ⚠️

> **CRITICAL: These tests MUST be written FIRST and approved before ANY implementation begins. Verify they FAIL for the right reasons.**

- [x] T062 [P] [US4] Write integration test for searchByKeyword() in tests/integration/search.test.ts - verify FTS5 search matches title
- [x] T063 [P] [US4] Write integration test for searchByKeyword() - verify FTS5 search matches content
- [x] T064 [P] [US4] Write integration test for searchByKeyword() - verify case-insensitive partial match
- [x] T065 [P] [US4] Write integration test for searchByKeyword() - verify empty results for no matches
- [x] T066 [P] [US4] Write integration test for searchByKeyword() - verify pagination support
- [x] T067 [P] [US4] Write integration test for searchByTags() with single tag - verify notes with tag returned
- [x] T068 [P] [US4] Write integration test for searchByTags() with multiple tags (AND logic) - verify only notes with ALL tags returned
- [x] T069 [P] [US4] Write integration test for searchByTags() with OR logic (matchAll=false) - verify notes with ANY tag returned
- [x] T070 [P] [US4] Write integration test for searchCombined() - verify keyword + tags (AND) filter works correctly
- [x] T071 [P] [US4] Write integration test for searchCombined() - verify pagination support
- [x] T072 Run all US4 tests and verify they FAIL (no implementation yet) - document failure reasons

### Implementation for User Story 4

- [x] T073 [P] [US4] Create notes-search library structure: src/lib/notes-search/{index.ts, search-service.ts}
- [x] T074 [P] [US4] Implement searchByKeyword(db, query, {page, pageSize}) in src/lib/notes-search/search-service.ts using FTS5
- [x] T075 [P] [US4] Implement searchByTags(db, tags, {matchAll, page, pageSize}) in src/lib/notes-search/search-service.ts using JSON queries
- [x] T076 [US4] Implement searchCombined(db, keyword, tags, {page, pageSize}) combining FTS5 + JSON tag filter
- [x] T077 [US4] Create public API exports in src/lib/notes-search/index.ts
- [x] T078 Run all US4 tests and verify they PASS - refactor if needed

**Checkpoint**: User Story 4 complete - search and filtering fully functional

---

## Phase 7: User Story 5 - AI Content Summarization (Priority: P5)

**Goal**: Generate AI summaries on-demand with retry logic and error handling

**Independent Test**: Create note → Request summary → Verify stored → Test retry/timeout/error scenarios

### Tests for User Story 5 (MANDATORY - TDD Non-Negotiable) ⚠️

> **CRITICAL: These tests MUST be written FIRST and approved before ANY implementation begins. Verify they FAIL for the right reasons.**

- [x] T079 [P] [US5] Write unit test for validateSummaryRequest() in tests/unit/notes-ai-summary.test.ts - verify min content length (50 chars)
- [x] T080 [P] [US5] Write unit test for retryWithBackoff() - verify exponential backoff delays (1s, 2s, 4s)
- [x] T081 [P] [US5] Write unit test for retryWithBackoff() - verify max retries enforced (3 attempts)
- [x] T082 [P] [US5] Write contract test for generateSummary() in tests/contract/ai-summary.test.ts - mock OpenAI success response
- [x] T083 [P] [US5] Write contract test for generateSummary() - mock OpenAI timeout, verify retry logic
- [x] T084 [P] [US5] Write contract test for generateSummary() - mock OpenAI error (503), verify error handling
- [x] T085 [P] [US5] Write contract test for generateSummary() - verify request format matches OpenAI API spec
- [x] T086 [P] [US5] Write contract test for generateSummary() - verify logging of model version, prompt, attempts
- [x] T087 [P] [US5] Write integration test in tests/integration/ai-summary.test.ts - verify summary stored with note (mocked AI)
- [x] T088 [P] [US5] Write integration test - verify summary returned when retrieving note
- [x] T089 [P] [US5] Write integration test - verify summary regeneration updates existing summary
- [x] T090 [P] [US5] Write integration test - verify ValidationError for content too short
- [x] T091 Run all US5 tests and verify they FAIL (no implementation yet) - document failure reasons

### Implementation for User Story 5

- [x] T092 [P] [US5] Install OpenAI SDK v4.x as dependency (npm install openai)
- [x] T093 [P] [US5] Create notes-ai-summary library structure: src/lib/notes-ai-summary/{index.ts, summary-service.ts, config.ts}
- [x] T094 [P] [US5] Create AI configuration in src/lib/notes-ai-summary/config.ts (model, timeout, retries, prompt template)
- [x] T095 [P] [US5] Implement validateSummaryRequest(content) pure function in src/lib/notes-ai-summary/summary-service.ts
- [x] T096 [P] [US5] Implement retryWithBackoff(fn, options) utility function with exponential backoff
- [x] T097 [US5] Implement generateSummary(content, options) in src/lib/notes-ai-summary/summary-service.ts with OpenAI integration
- [x] T098 [US5] Add logging for all AI requests (model version, prompt, attempts, duration) per FR-016
- [x] T099 [US5] Implement timeout handling (30s per request) and retry logic (3 attempts) per FR-014/FR-015
- [x] T100 [US5] Create public API exports in src/lib/notes-ai-summary/index.ts
- [x] T101 [US5] Update notes-core createNote/updateNote to accept and store summary metadata (summaryModelVersion, summaryGeneratedAt)
- [x] T102 Run all US5 tests and verify they PASS - refactor if needed

**Checkpoint**: User Story 5 complete - AI summarization fully functional with robust error handling

---

## Phase 8: REST API Layer (Cross-Cutting)

**Purpose**: Expose libraries through REST API endpoints

- [x] T103 [P] Create OpenAPI 3.1 specification file validation test in tests/contract/api-spec.test.ts
- [x] T104 [P] Create API route definitions in src/api/routes.ts (7 endpoints from contracts/openapi.yaml)
- [x] T105 [P] Create request handlers in src/api/handlers.ts that delegate to library functions
- [x] T106 [P] Create error handling middleware in src/api/middleware.ts to map library errors to HTTP status codes
- [x] T107 [P] Create logging middleware to log all requests/responses
- [x] T108 [P] Create CORS middleware for local development
- [x] T109 Integrate API layer with Vite dev server in vite.config.ts
- [x] T110 Write API integration tests for all 7 endpoints in tests/integration/api.test.ts
- [x] T111 Test POST /notes (create) - verify 201 response with Note object
- [x] T112 Test GET /notes/{id} (get) - verify 200 response, 404 for not found
- [x] T113 Test PATCH /notes/{id} (update) - verify 200 response, 409 for version conflict
- [x] T114 Test DELETE /notes/{id} (delete) - verify 204 response
- [x] T115 Test GET /notes (list) - verify pagination parameters work correctly
- [x] T116 Test GET /notes/search (search) - verify keyword and tag filtering
- [x] T117 Test POST /notes/{id}/summary (AI summary) - verify 200 response, 503/504 for errors
- [x] T118 Run all API tests and verify OpenAPI contract compliance

---

## Phase 9: User Interface (Cross-Cutting)

**Purpose**: Create vanilla JavaScript frontend for note management

- [x] T119 [P] Create HTML structure in src/ui/index.html (note list, note editor, search form)
- [x] T120 [P] Create CSS styles in src/ui/styles/main.css (layout, typography, responsive design)
- [x] T121 [P] Create CSS component styles in src/ui/styles/components.css (note cards, forms, buttons)
- [x] T122 [P] Create UI orchestration logic in src/ui/app.ts (API calls, DOM manipulation, event handlers)
- [x] T123 Implement note list view with pagination controls
- [x] T124 Implement note creation form with validation
- [x] T125 Implement note editing view with partial update support
- [x] T126 Implement note deletion with confirmation dialog
- [x] T127 Implement search form with keyword and tag filters
- [x] T128 Implement AI summary button with loading/error states
- [x] T129 Add client-side validation matching backend rules
- [x] T130 Add error toasts for user feedback
- [x] T131 Test UI manually with various user flows

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Final refinements, documentation, and deployment preparation

- [x] T132 [P] Add npm script "test" to run all tests with coverage report
- [x] T133 [P] Add npm script "test:watch" for TDD workflow
- [x] T134 [P] Add npm script "test:unit" to run only unit tests
- [x] T135 [P] Add npm script "test:integration" to run only integration tests
- [x] T136 [P] Add npm script "test:contract" to run only contract tests
- [x] T137 [P] Add npm script "build" to create production bundle
- [x] T138 [P] Add npm script "dev" to start Vite dev server
- [x] T139 [P] Add npm script "preview" to preview production build
- [x] T140 [P] Add npm script "db:reset" to drop and recreate database
- [x] T141 Verify all 20 functional requirements (FR-001 to FR-020) are implemented and tested
- [x] T142 Verify all 5 user stories have passing acceptance scenario tests
- [x] T143 Run full test suite and verify >80% code coverage
- [x] T144 Run linter (if configured) and fix all warnings
- [x] T145 Update README.md with complete setup, usage, and API documentation
- [x] T146 Create .env.example with all required environment variables documented
- [x] T147 Test database migration from empty → full schema
- [x] T148 Test application with 1000+ notes to verify performance targets (SC-002, SC-003)
- [x] T149 Test concurrent write operations (10-20 simultaneous updates) to verify no corruption
- [x] T150 Manual testing of all user flows from quickstart.md
- [x] T151 Security audit: verify UUIDs non-guessable, SQL injection prevention, input sanitization
- [x] T152 Create deployment documentation (environment setup, database initialization, API key configuration)

---

## Dependencies & Parallel Execution

### Story Completion Order (Sequential)

```
Phase 1 (Setup) 
  ↓
Phase 2 (Foundational) ← MUST complete before ANY user story
  ↓
├─ Phase 3 (US1 - P1) ← MVP Core
│    ↓
├─ Phase 4 (US2 - P2) ← Depends on US1 (needs createNote)
│    ↓
├─ Phase 5 (US3 - P3) ← Depends on US1 (adds tags to notes)
│    ↓
├─ Phase 6 (US4 - P4) ← Depends on US3 (searches tags)
│    ↓
└─ Phase 7 (US5 - P5) ← Depends on US1 (summarizes note content)
     ↓
Phase 8 (API Layer) ← Can start after US1, incrementally add endpoints
  ↓
Phase 9 (UI) ← Can start after API endpoints available
  ↓
Phase 10 (Polish) ← Final validation
```

### Parallel Opportunities Per Phase

**Phase 2 (Foundational)**: Tasks T010-T015 can run in parallel (different files)

**Phase 3 (US1)**:
- Tests T017-T026 can all be written in parallel
- Implementation T028 can run in parallel with T029-T032 (validation is independent)

**Phase 4 (US2)**:
- Tests T035-T041 can all be written in parallel
- Implementation T043 can run in parallel with T044 (pagination helpers are independent)

**Phase 5 (US3)**:
- Tests T047-T055 can all be written in parallel
- Implementation T057 can run in parallel with T058-T060 (normalizeTags is independent)

**Phase 6 (US4)**:
- Tests T062-T071 can all be written in parallel
- Implementation T074-T075 can run in parallel (searchByKeyword and searchByTags are independent)

**Phase 7 (US5)**:
- Tests T079-T091 can all be written in parallel
- Implementation T094-T095-T096 can run in parallel (config, validation, retry are independent)

**Phase 8 (API)**:
- Tasks T104-T108 can run in parallel (routes, handlers, middleware are separate files)
- Tests T111-T117 can run in parallel (different endpoints)

**Phase 9 (UI)**:
- Tasks T119-T122 can run in parallel (HTML, CSS, JS are separate concerns)

**Phase 10 (Polish)**:
- Tasks T132-T140 can run in parallel (npm scripts)

---

## Implementation Strategy

### MVP Delivery (Weeks 1-2)

**Scope**: Phase 1 + Phase 2 + Phase 3 (US1) + Phase 4 (US2)

**Deliverables**:
- Working note CRUD operations
- Pagination and listing
- Complete test coverage
- Basic API endpoints (/notes, /notes/{id})

**Value**: Users can create, read, update, delete, and list notes - fully functional basic note app

### Enhanced Features (Weeks 3-4)

**Scope**: Phase 5 (US3) + Phase 6 (US4)

**Deliverables**:
- Tag organization
- Search by keyword and tags
- Enhanced API endpoints (/notes/search)

**Value**: Users can organize and find notes efficiently

### AI Features (Week 5)

**Scope**: Phase 7 (US5)

**Deliverables**:
- AI summarization with retry logic
- Error handling and logging
- API endpoint (/notes/{id}/summary)

**Value**: AI-powered enhancement for note utility

### Polish (Week 6)

**Scope**: Phase 8 + Phase 9 + Phase 10

**Deliverables**:
- Complete REST API
- User interface
- Documentation
- Performance validation
- Security audit

**Value**: Production-ready application

---

## Task Summary

**Total Tasks**: 152
- Phase 1 (Setup): 8 tasks
- Phase 2 (Foundational): 8 tasks (blocking)
- Phase 3 (US1 - P1): 18 tasks (11 tests + 7 implementation)
- Phase 4 (US2 - P2): 12 tasks (8 tests + 4 implementation)
- Phase 5 (US3 - P3): 15 tasks (10 tests + 5 implementation)
- Phase 6 (US4 - P4): 17 tasks (11 tests + 6 implementation)
- Phase 7 (US5 - P5): 24 tasks (13 tests + 11 implementation)
- Phase 8 (API Layer): 16 tasks (1 test setup + 15 implementation/tests)
- Phase 9 (UI): 13 tasks (all implementation)
- Phase 10 (Polish): 21 tasks (validation + documentation)

**Test Tasks**: 71 (47% of total - enforces TDD)
**Implementation Tasks**: 81 (53% of total)

**Parallel Opportunities**: ~50 tasks can run in parallel within their phases

**Estimated Timeline**: 6 weeks (1-2 developers)
- MVP (US1+US2): 2 weeks
- Enhanced (US3+US4): 2 weeks
- AI (US5): 1 week
- Polish: 1 week

---

## Constitution Compliance Verification

✅ **Principle I - Library-First**: Tasks organized to build libraries before API layer
✅ **Principle II - TDD**: 71 test tasks MANDATORY, all marked to run before implementation
✅ **Principle III - Functional**: Validation, normalization, pagination all pure functions
✅ **Principle IV - API-First**: OpenAPI contract test in Phase 8
✅ **Principle V - Simplicity**: Minimal dependencies, direct SQL, vanilla JS UI
✅ **Principle VI - Integration-First**: Integration tests use real SQLite (42 integration tests)
✅ **Principle VII - Spec as Truth**: All tasks trace to user stories and FRs from spec.md
✅ **Principle VIII - AI Control**: US5 includes retry, timeout, logging, error handling (13 tests)

---

## Next Steps

1. Review this task list with stakeholders
2. Create issues/tickets in project management tool (optional)
3. Begin Phase 1 (Setup) - should complete in 1-2 hours
4. Complete Phase 2 (Foundational) - checkpoint before user stories
5. Execute phases 3-7 in priority order (P1→P5)
6. Validate MVP (US1+US2) before proceeding to US3
7. Use `/speckit.implement` to execute tasks (when available) or implement manually following TDD workflow

**Ready for implementation**: All tasks defined, dependencies clear, test-first approach enforced
