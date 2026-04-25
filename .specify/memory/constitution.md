<!--
Sync Impact Report:
- Version: initial → 1.0.0
- Principles established: 8 core principles defined
- Added sections: Core Principles, Development Workflow, Governance
- Templates requiring updates:
  ✅ .specify/memory/constitution.md (this file)
  ⚠ .specify/templates/plan-template.md (pending validation)
  ⚠ .specify/templates/spec-template.md (pending validation)
  ⚠ .specify/templates/tasks-template.md (pending validation)
  ⚠ .specify/templates/commands/*.md (pending validation)
- Follow-up: Validate dependent templates align with established principles
-->

# Note-Taking API Constitution

## Core Principles

### I. Library-First Architecture

Every feature MUST be implemented as an independent, reusable library before integration into the main application. Libraries MUST be:
- Self-contained with clear boundaries and minimal external dependencies
- Independently testable without requiring the full application context
- Well-documented with clear API contracts and usage examples
- Purpose-driven: no organizational-only libraries without functional value

**Rationale**: Library-first architecture enforces modularity, reusability, and testability from the start. It prevents tight coupling and enables features to be extracted, shared, or replaced without cascading changes throughout the codebase.

### II. Test-Driven Development (NON-NEGOTIABLE)

TDD is mandatory for all implementation work. The required workflow is:
1. Write failing tests that define expected behavior
2. Obtain user/stakeholder approval of test specifications
3. Verify tests fail for the right reasons
4. Implement minimum code to make tests pass
5. Refactor while keeping tests green

No implementation code is permitted before corresponding failing tests exist. Red-Green-Refactor cycle MUST be strictly enforced.

**Rationale**: TDD ensures that all code is testable, validated, and purpose-driven. It prevents scope creep, reduces defects, and serves as living documentation of system behavior. Tests written after implementation often miss edge cases and become validation theater.

### III. Functional Programming Patterns

Code MUST favor functional programming principles:
- Pure functions without side effects wherever possible
- Immutable data structures; avoid in-place mutations
- Declarative composition over imperative control flow
- Minimal use of classes; prefer functions and data transformation
- Shared mutable state MUST be avoided or explicitly justified

**Rationale**: Functional patterns produce more predictable, testable, and maintainable code. Pure functions are easier to reason about, parallelize, and test. Immutability prevents entire categories of bugs related to unexpected state changes.

### IV. API-First Design

All functionality MUST be defined through API contracts before implementation:
- API specifications (OpenAPI/Swagger, GraphQL schemas, etc.) created first
- Endpoints, request/response formats, and error codes documented upfront
- Consumer requirements drive API design, not implementation convenience
- Breaking changes require versioning and migration plans

**Rationale**: API-first design ensures that interfaces are deliberate, consumer-focused, and stable. It enables parallel development, better testing, and prevents implementation details from leaking into the API surface.

### V. Simplicity Enforcement

Simplicity MUST be prioritized over cleverness or premature optimization:
- Start with the simplest solution that could work
- YAGNI (You Aren't Gonna Need It): no speculative features or abstractions
- Over-engineering MUST be justified with concrete current requirements
- Complexity requires explicit documentation and approval
- Prefer boring, proven solutions over novel approaches

**Rationale**: Unnecessary complexity is the primary source of bugs, maintenance burden, and cognitive overhead. Simple code is easier to understand, modify, and delete. Premature abstractions often solve the wrong problem.

### VI. Integration-First Testing

Real systems MUST be preferred over mocks in testing:
- Integration tests with actual databases, APIs, and services are required
- Mocks permitted only when: external system unavailable, prohibitive cost, or non-deterministic behavior
- Mock usage MUST be documented with justification
- Contract tests required when mocking external dependencies
- Test environments MUST mirror production architecture

**Rationale**: Mocks test assumptions, not reality. Integration tests catch configuration errors, version mismatches, and incorrect assumptions about external behavior. Over-reliance on mocks produces brittle tests that pass despite broken integration.

### VII. Specifications as Single Source of Truth

All code MUST trace back to defined specifications:
- Features begin with written specifications (in `.specify/features/`)
- Implementation without corresponding spec is prohibited
- Changes to behavior require spec updates first
- Specifications define what to build; code defines how
- Orphaned code (not traceable to specs) MUST be removed or documented

**Rationale**: Specifications provide context, rationale, and expected behavior that code alone cannot express. Spec-first workflow prevents scope drift, ensures stakeholder alignment, and creates an audit trail for all decisions.

### VIII. AI Feature Control

If AI features are implemented, they MUST be controlled and validated:
- AI outputs MUST be deterministic and reproducible where possible
- Non-deterministic AI MUST include confidence scoring and human review gates
- No critical business logic may rely solely on AI output without validation
- AI model versions, prompts, and parameters MUST be version-controlled
- Fallback mechanisms required for AI failures
- AI decisions MUST be explainable and auditable

**Rationale**: AI systems are probabilistic and can fail silently or produce incorrect outputs with high confidence. Critical systems require determinism, auditability, and fallback mechanisms that pure AI cannot provide.

## Development Workflow

### Specification-Driven Process

1. Create feature specification in `.specify/features/[feature-name]/spec.md`
2. Define API contracts (OpenAPI, schemas, interfaces)
3. Write tests based on specifications (TDD workflow)
4. Implement as library in `src/lib/[library-name]/`
5. Validate against specifications and tests
6. Integrate library into application
7. Update specifications if requirements change

### Code Review Requirements

All code reviews MUST verify:
- Corresponding specification exists and is up-to-date
- Tests written before implementation (TDD compliance)
- Functional programming patterns applied appropriately
- API contracts defined and followed
- Simplicity preferred; complexity justified
- Integration tests included for external dependencies
- AI features (if any) are controlled and validated

### Quality Gates

Code MUST NOT merge until:
- All tests pass (unit, integration, contract)
- Code coverage meets project minimums
- API contracts validated against implementation
- Specifications updated to reflect any approved changes
- Principle compliance verified in review

## Governance

This constitution supersedes all other coding practices, style guides, and conventions. It defines the architectural and process principles that are non-negotiable for this project.

### Amendment Process

1. Proposed changes documented with rationale
2. Review against current codebase compliance
3. Approval required from project stakeholders
4. Migration plan created for existing code if needed
5. Constitution version incremented per semantic versioning
6. All dependent templates and documentation updated

### Compliance Enforcement

- All pull requests MUST demonstrate principle compliance
- Reviewers MUST reject non-compliant code with reference to specific principles
- Technical debt that violates principles MUST be documented and prioritized for resolution
- Exceptions require explicit written justification and time-bounded remediation plans

### Versioning

Constitution follows semantic versioning (MAJOR.MINOR.PATCH):
- **MAJOR**: Backward-incompatible principle removals or redefinitions
- **MINOR**: New principles added or material expansion of guidance
- **PATCH**: Clarifications, wording fixes, non-semantic refinements

**Version**: 1.0.0 | **Ratified**: 2026-04-25 | **Last Amended**: 2026-04-25
