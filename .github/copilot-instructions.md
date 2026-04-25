<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
specs/001-notes-crud-api/plan.md

Key design documents:
- Feature specification: specs/001-notes-crud-api/spec.md
- Implementation plan: specs/001-notes-crud-api/plan.md
- Data model: specs/001-notes-crud-api/data-model.md
- API contracts: specs/001-notes-crud-api/contracts/
- Research decisions: specs/001-notes-crud-api/research.md
- Quick start guide: specs/001-notes-crud-api/quickstart.md

Technical decisions:
- Language: JavaScript ES2022+ (vanilla, no heavy frameworks)
- Build tool: Vite 5.x
- Database: SQLite with better-sqlite3 driver
- Testing: Vitest (unit + integration)
- AI provider: OpenAI GPT-4o-mini
- Architecture: Library-first with three core libraries (notes-core, notes-search, notes-ai-summary)

Constitution principles:
- Library-First Architecture (Principle I)
- Test-Driven Development - NON-NEGOTIABLE (Principle II)
- Functional Programming Patterns (Principle III)
- API-First Design (Principle IV)
- Simplicity Enforcement (Principle V)
- Integration-First Testing (Principle VI)
- Specifications as Source of Truth (Principle VII)
- AI Feature Control (Principle VIII)
<!-- SPECKIT END -->
