# Feature Specification: Notes API

**Feature Branch**: `001-notes-crud-api`  
**Created**: 2026-04-25  
**Status**: Draft  
**Input**: User description: "Build a smart note-taking application where users can create, update, delete, and manage notes with titles and content. Notes should be easily accessible in a list view and editable in a dedicated view. Each note can optionally include tags for organization, and users should be able to search notes by keywords and tags. Include an AI feature that summarizes note content into a short, readable summary. The summary must be generated on demand and stored alongside the note. The system should prioritize simplicity: no nested folders, no complex hierarchies, and no unnecessary features. Focus on a clean and efficient note management experience."

## Clarifications

### Session 2026-04-25

- Q: What is the expected performance target for concurrent WRITE operations (create, update, delete)? → A: 10-20 concurrent writes - balanced for typical usage, standard DB patterns
- Q: What should be the timeout and retry policy for AI summarization requests? → A: 30s timeout, 3 retries - very reliable but poor user experience
- Q: How should the system handle partial updates when a user updates only title OR content OR tags (not all fields)? → A: Allow partial updates - any combination of fields can be updated independently
- Q: Should the note listing endpoint support pagination, or always return all notes? → A: Pagination with default page size 50, configurable up to 200
- Q: When filtering by multiple tags, should the default behavior match notes with ALL tags (AND logic) or ANY tag (OR logic)? → A: ALL tags required (AND logic) - narrow, precise results

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Basic Note Management (Priority: P1)

Users can create a new note with a title and content, edit existing notes, and delete notes they no longer need. This represents the core value proposition of the application.

**Why this priority**: Without basic CRUD operations, the application cannot function. This is the minimum viable product that delivers immediate value to users who need to capture and manage information.

**Independent Test**: Can be fully tested by creating a note via API, retrieving it to verify storage, updating the content, and deleting it. Delivers immediate value as a basic note storage system.

**Acceptance Scenarios**:

1. **Given** no existing notes, **When** user creates a note with title "Meeting Notes" and content "Discuss Q2 roadmap", **Then** note is stored with unique ID and returns success
2. **Given** an existing note, **When** user updates the note's title or content, **Then** changes are persisted and updated timestamp is recorded
3. **Given** an existing note, **When** user updates only one field (e.g., title only, leaving content unchanged), **Then** only the specified field is modified and other fields remain unchanged (partial update support)
4. **Given** an existing note, **When** user deletes the note, **Then** note is removed from storage and no longer appears in queries
5. **Given** user attempts to create a note without a title, **When** validation runs, **Then** system returns error indicating title is required
6. **Given** user attempts to update a non-existent note, **When** update request is sent, **Then** system returns error indicating note not found

---

### User Story 2 - Note Listing and Retrieval (Priority: P2)

Users can view all their notes in a list format and retrieve individual notes for viewing or editing. Notes are presented in a clear, organized manner.

**Why this priority**: After creating notes, users need to find and access them. This builds on P1 to create a complete basic experience.

**Independent Test**: Can be fully tested by creating multiple notes and verifying the list endpoint returns all notes with correct metadata, and that individual notes can be retrieved by ID.

**Acceptance Scenarios**:

1. **Given** multiple notes exist, **When** user requests note list without pagination parameters, **Then** first 50 notes are returned with ID, title, creation date, last modified date, and pagination metadata (total count, current page, has more)
2. **Given** more than 50 notes exist, **When** user requests note list with page size of 100, **Then** first 100 notes are returned with pagination metadata
3. **Given** user is on page 2, **When** user requests next page, **Then** next batch of notes (51-100) is returned
4. **Given** a specific note ID, **When** user requests that note, **Then** full note details including title and content are returned
5. **Given** no notes exist, **When** user requests note list, **Then** empty list is returned with success status and total count of 0
6. **Given** notes exist, **When** user requests note list, **Then** notes are ordered by last modified date (most recent first)

---

### User Story 3 - Tag Organization (Priority: P3)

Users can add optional tags to notes for categorization and organization. Tags help users group related notes and find them later.

**Why this priority**: Tags enhance organization but aren't essential for basic functionality. Users can get value from P1 and P2 without tags.

**Independent Test**: Can be fully tested by creating notes with tags, verifying tags are stored and retrieved, and that multiple notes can share tags.

**Acceptance Scenarios**:

1. **Given** creating or updating a note, **When** user provides tags like ["work", "important"], **Then** tags are stored with the note
2. **Given** a note with tags, **When** user retrieves the note, **Then** all associated tags are returned
3. **Given** a note with tags, **When** user updates the note to remove tags, **Then** tags are cleared from the note
4. **Given** tags are provided, **When** validation runs, **Then** duplicate tags in the same note are prevented
5. **Given** tags are provided, **When** storing tags, **Then** tag names are normalized (trimmed, lowercase) for consistency

---

### User Story 4 - Search by Keywords and Tags (Priority: P4)

Users can search for notes by entering keywords that match title or content, or by filtering by specific tags. Search helps users quickly locate relevant notes.

**Why this priority**: Search enhances discoverability but requires notes and tags to exist first. It's valuable but builds on all previous stories.

**Independent Test**: Can be fully tested by creating notes with various titles, content, and tags, then verifying search queries return correct matching notes.

**Acceptance Scenarios**:

1. **Given** notes with various content, **When** user searches for a keyword like "roadmap", **Then** all notes with "roadmap" in title or content are returned
2. **Given** notes with tags, **When** user filters by single tag "work", **Then** all notes tagged with "work" are returned
3. **Given** notes with various tags, **When** user filters by multiple tags ["work", "important"], **Then** only notes containing ALL specified tags are returned (AND logic by default)
4. **Given** notes exist, **When** user searches with both keyword and tag filters, **Then** only notes matching keyword AND containing all specified tags are returned
5. **Given** a search term, **When** search executes, **Then** results are case-insensitive and include partial matches
6. **Given** no matches for search criteria, **When** search completes, **Then** empty list is returned with success status

---

### User Story 5 - AI Content Summarization (Priority: P5)

Users can request an AI-generated summary of a note's content. The summary is generated on demand, stored with the note, and can be regenerated if content changes.

**Why this priority**: AI summarization is a value-add feature that enhances note utility but isn't required for core functionality. It should be implemented after all basic features are solid.

**Independent Test**: Can be fully tested by creating a note with substantial content, requesting summary generation, verifying the summary is stored and retrievable, and that regeneration updates the summary.

**Acceptance Scenarios**:

1. **Given** a note with content, **When** user requests summary generation, **Then** AI service generates a concise summary (2-3 sentences) and stores it with the note
2. **Given** a note with an existing summary, **When** user retrieves the note, **Then** summary is included in the response
3. **Given** a note's content is updated, **When** user requests summary regeneration, **Then** new summary is generated reflecting updated content
4. **Given** AI service is unavailable, **When** user requests summary, **Then** system returns error with appropriate fallback message
5. **Given** a note with minimal content (<50 characters), **When** user requests summary, **Then** system indicates content too short for meaningful summary
6. **Given** AI generation fails or produces low-confidence output, **When** summary is attempted, **Then** error is logged and user is notified to retry

---

### Edge Cases

- What happens when a note title exceeds reasonable length (e.g., >500 characters)?
- What happens when note content is extremely large (e.g., >100KB)?
- How does the system handle concurrent updates to the same note?
- What happens if AI summarization request times out or fails after multiple retries?
- How does search perform with special characters or escape sequences in queries?
- What happens when user attempts to add excessive number of tags (e.g., >50 tags per note)?
- How does the system handle malformed or missing note IDs in requests?

## Library Architecture *(mandatory - Constitution Principle I)*

### Proposed Libraries

- **notes-core**: Core note management operations (CRUD)
  - **API surface**: 
    - `createNote(title: string, content: string, tags?: string[]): Note`
    - `updateNote(id: string, updates: Partial<Note>): Note` - supports partial updates (any field independently)
    - `deleteNote(id: string): boolean`
    - `getNote(id: string): Note | null`
    - `listNotes(options?: ListOptions): PaginatedResult<Note>` - supports pagination (default 50, max 200 per page)
  - **Dependencies**: None (data storage abstraction injected)
  - **Consumers**: REST API endpoints, CLI tools, future integrations

- **notes-search**: Search and filtering capabilities
  - **API surface**:
    - `searchByKeyword(query: string, options?: SearchOptions): PaginatedResult<Note>` - supports pagination
    - `searchByTags(tags: string[], matchAll?: boolean, options?: SearchOptions): PaginatedResult<Note>` - supports pagination; default matchAll=true (AND logic)
    - `searchCombined(keyword: string, tags: string[], options?: SearchOptions): PaginatedResult<Note>` - supports pagination; uses AND logic for tags
  - **Dependencies**: notes-core (for note data access)
  - **Consumers**: REST API search endpoints, CLI search commands

- **notes-ai-summary**: AI-powered note summarization
  - **API surface**:
    - `generateSummary(content: string): Promise<SummaryResult>`
    - `validateSummaryRequest(content: string): ValidationResult`
  - **Dependencies**: External AI service client (OpenAI, Anthropic, etc.)
  - **Consumers**: REST API summary endpoint, background summary jobs

### Library Integration

1. **notes-core** serves as the foundation and is independent of other libraries
2. **notes-search** imports and uses notes-core to access note data but adds no new data mutations
3. **notes-ai-summary** is completely independent and returns results that notes-core stores
4. REST API layer orchestrates all three libraries without any library depending on the API layer
5. Each library exposes pure functions where possible, with side effects (I/O, AI calls) clearly isolated

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow users to create notes with a required title (1-500 characters) and required content (1-100,000 characters)
- **FR-002**: System MUST allow users to update existing notes' title, content, and/or tags independently (partial updates supported via PATCH semantics)
- **FR-003**: System MUST allow users to delete notes permanently
- **FR-004**: System MUST persist notes with unique identifiers, creation timestamp, and last modified timestamp
- **FR-005**: System MUST return paginated list of notes with metadata (ID, title, created date, modified date); default page size 50, maximum 200, with total count and pagination metadata
- **FR-006**: System MUST retrieve individual notes by ID with full content
- **FR-007**: System MUST allow users to optionally attach tags (0-20 tags per note, each 1-50 characters)
- **FR-008**: System MUST normalize tags (trim whitespace, convert to lowercase, remove duplicates)
- **FR-009**: System MUST support keyword search across note titles and content (case-insensitive, partial match) with pagination support
- **FR-010**: System MUST support filtering notes by one or more tags with pagination support; default behavior requires ALL tags to match (AND logic), with optional parameter to match ANY tag (OR logic)
- **FR-011**: System MUST support combined search (keyword + tags) with pagination support; tag filtering uses AND logic by default
- **FR-012**: System MUST generate AI summaries on-demand (not automatically)
- **FR-013**: System MUST store AI-generated summaries alongside notes for future retrieval
- **FR-014**: System MUST handle AI service failures gracefully with appropriate error messages and implement retry logic (3 retries with exponential backoff)
- **FR-015**: System MUST validate AI summary requests (minimum content length, service availability) and enforce 30-second timeout per request
- **FR-016**: System MUST log all AI interactions including model version, prompt, confidence scores, timeout events, and retry attempts
- **FR-017**: System MUST return notes in last-modified-descending order by default
- **FR-018**: System MUST validate all inputs and return clear error messages for invalid requests
- **FR-019**: System MUST ensure note IDs are globally unique and non-guessable
- **FR-020**: System MUST handle concurrent operations safely with support for 10-20 concurrent write operations using optimistic locking (prevent race conditions on updates)

### Key Entities

- **Note**: Represents a user's note entry
  - Unique identifier (UUID)
  - Title (required, 1-500 chars)
  - Content (required, 1-100,000 chars)
  - Tags (optional array of strings, 0-20 tags)
  - AI-generated summary (optional, generated on demand)
  - Creation timestamp
  - Last modified timestamp
  - Metadata: AI model version used for summary (if applicable)

- **Tag**: Simple string identifier for categorization
  - Normalized format (lowercase, trimmed)
  - Can be associated with multiple notes
  - No hierarchical structure

- **SummaryResult**: Result of AI summarization request
  - Summary text (2-3 sentences)
  - Confidence score (if available from AI service)
  - Model version used
  - Generation timestamp
  - Success/failure status

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can create and save a note in under 5 seconds from API request to confirmation
- **SC-002**: Users can retrieve a paginated list of notes (50 per page) in under 500ms; retrieving 1000 notes across pagination in under 5 seconds total
- **SC-003**: Search queries return paginated results in under 2 seconds for databases with up to 10,000 notes
- **SC-004**: 95% of AI summary requests complete successfully within 30 seconds (including retries); total maximum wait time is 2 minutes (30s timeout × 3 retries with backoff)
- **SC-005**: System handles at least 100 concurrent read operations without performance degradation
- **SC-006**: System handles 10-20 concurrent write operations (create, update, delete) without data corruption or significant latency increase
- **SC-007**: Zero data loss on note operations (create, update, delete)
- **SC-008**: Note search returns 100% accurate results (no false negatives for exact matches)
- **SC-009**: API error messages enable users to correct invalid requests without technical support
- **SC-010**: AI summary failures include clear fallback guidance and do not block other note operations
- **SC-011**: Tag normalization eliminates 100% of duplicate tags due to case/whitespace differences

## Assumptions

- Users will access the API through HTTP REST endpoints (API-first design per Constitution Principle IV)
- Authentication and authorization are handled by a separate system and are out of scope for this feature
- Each user's notes are isolated (multi-tenancy boundary is enforced externally)
- AI summarization will use a third-party service (OpenAI, Anthropic, etc.) with API key configuration
- Notes do not support rich text formatting or embedded media in v1 (plain text only)
- No nested folders or hierarchical organization (explicit simplicity constraint from requirements)
- Tag management is limited to CRUD operations (no tag renaming, merging, or analytics in v1)
- Search is in-memory or database-query based (no external search engine like Elasticsearch in v1)
- System will be deployed as a single service (no microservices architecture in v1)
- Data storage implementation (SQL, NoSQL, file system) is abstracted and can be decided during planning
- Concurrent access by same user is unlikely; optimistic locking is sufficient
- AI summaries are regenerated manually, not automatically when content changes
- Summary generation is synchronous (user waits for response); background processing is out of scope for v1
- English language content for AI summarization; internationalization is out of scope
- API rate limiting and abuse prevention are handled by infrastructure, not application logic
