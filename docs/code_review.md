# Code Review Guidelines

## 1. General Principles

Code review is a mandatory part of every implementation.

Before considering any task complete, review all changes introduced during the task.

The goal is to ensure that the code is:

- Correct.
- Secure.
- Maintainable.
- Readable.
- Testable.
- Efficient.
- Consistent with the existing architecture.

Follow these principles:

- Review code objectively and critically.
- Focus on real problems, not personal stylistic preferences.
- Identify root causes rather than symptoms.
- Prefer simple and maintainable solutions.
- Do not approve code just because it compiles.
- Do not introduce unnecessary refactoring.
- Never ignore potential security or data integrity issues.
- Do not claim that a review was completed if it was not performed.

Review your own changes as if they were submitted by another developer.

## 2. Review Scope

Review all files modified or created during the task.

Check:

- New functionality.
- Modified functionality.
- Removed functionality.
- Dependencies.
- Configuration changes.
- Database changes and migrations.
- API contract changes.
- Tests.
- Documentation.
- Build and deployment configuration.

Consider potential side effects on existing functionality.

Avoid reviewing or modifying unrelated code unless a direct dependency or problem is discovered.

## 3. Correctness and Business Logic

Verify:

- Implementation matches the requirements.
- Business rules are correctly implemented.
- Edge cases are handled.
- Input validation is correct.
- Null and empty values are handled safely.
- Error scenarios are handled appropriately.
- No unexpected behavior is introduced.
- State transitions are correct.
- Data integrity is preserved.
- Concurrent operations are handled where relevant.

Look for:

- Incorrect conditions.
- Off-by-one errors.
- Incorrect calculations.
- Missing validation.
- Incorrect assumptions.
- Race conditions.
- Duplicate operations.
- Incomplete workflows.

Do not assume that code is correct just because its happy path works.

## 4. Architecture and Maintainability

Verify:

- Changes follow the existing project architecture.
- Responsibilities are properly separated.
- SOLID principles are respected.
- Business logic is not placed in inappropriate layers.
- Dependencies point in the correct direction.
- No circular dependencies are introduced.
- Existing abstractions are reused when appropriate.
- No unnecessary abstractions are introduced.
- Components, services and classes have clear responsibilities.
- Code duplication is avoided.
- Methods and classes are not unnecessarily complex.

Do not introduce architectural patterns without a clear justification.

## 5. Frontend Review - Angular

### Components

Verify:

- Components have a single clear responsibility.
- Components are not unnecessarily large.
- Business logic is not unnecessarily placed in templates.
- Inputs and outputs are correctly typed.
- Lifecycle hooks are used appropriately.
- Components do not introduce unnecessary coupling.
- Change detection is handled correctly.

### TypeScript

Verify:

- Strict typing is respected.
- Unnecessary `any` usage is avoided.
- Type assertions are justified.
- Nullability is handled correctly.
- Interfaces and types represent actual domain concepts.
- No unsafe type conversions are introduced.

### Signals and RxJS

Verify:

- Signals are used appropriately.
- Computed state is derived correctly.
- Effects are not used unnecessarily.
- Subscriptions are properly managed.
- Memory leaks are avoided.
- Observable streams handle errors correctly.
- Race conditions are considered.
- Unnecessary subscriptions and duplicate requests are avoided.

### HTTP and State Management

Verify:

- API calls use dedicated services.
- Request and response types are correct.
- Loading and error states are handled.
- State updates are predictable.
- Sensitive information is not exposed.
- Duplicate API requests are avoided where appropriate.

### UI and Accessibility

Verify:

- Semantic HTML is used.
- Keyboard navigation works.
- Accessible labels are provided.
- Forms provide meaningful validation feedback.
- Layouts are responsive.
- Existing design system conventions are respected.
- Loading, empty and error states are implemented.

## 6. Backend Review - .NET / C#

### Architecture

Verify:

- Controllers and endpoints remain thin.
- Business logic is located in appropriate layers.
- DTOs are used for API contracts.
- Domain entities are not unnecessarily exposed.
- Dependency Injection is used correctly.
- Dependencies respect architectural boundaries.

### C# Code Quality

Verify:

- Nullable reference types are handled correctly.
- Async operations use async/await.
- No unnecessary `.Result` or `.Wait()` usage exists.
- CancellationToken is propagated appropriately.
- Exceptions are handled correctly.
- No unnecessary static mutable state exists.
- Resources are disposed properly.
- Methods and classes have clear responsibilities.

### Entity Framework Core

Verify:

- Queries are efficient.
- N+1 problems are avoided.
- Unnecessary data is not loaded.
- AsNoTracking is used for suitable read-only queries.
- Pagination is implemented where necessary.
- Transactions are used appropriately.
- Database constraints are respected.
- Migrations are safe and consistent.
- Concurrent modifications are considered.

### API Design

Verify:

- HTTP methods are used correctly.
- HTTP status codes are appropriate.
- Validation is performed.
- Error responses are consistent.
- Authorization is enforced.
- API contracts remain compatible where required.
- Sensitive internal information is not exposed.

## 7. Security Review

Security must receive special attention.

Check for:

- SQL injection.
- Cross-site scripting (XSS).
- Cross-site request forgery (CSRF), where applicable.
- Broken access control.
- Missing authorization checks.
- Insecure direct object references.
- Sensitive data exposure.
- Hardcoded credentials.
- Unsafe deserialization.
- Improper input validation.
- Insecure file uploads.
- Information leakage through error messages.
- Insecure logging.
- Weak authentication mechanisms.

Verify that:

- Authentication and authorization are correctly enforced.
- Users can access only resources they are authorized to access.
- Secrets are stored outside source control.
- Sensitive information is not logged.
- External input is treated as untrusted.
- Least privilege principles are respected.

Never expose passwords, tokens, API keys or personal information.

## 8. Performance Review

Identify potential performance problems.

Check:

- Unnecessary database queries.
- Excessive database round trips.
- Missing pagination.
- Unnecessary object allocations.
- Large payloads.
- Inefficient collection operations.
- Repeated calculations.
- Unnecessary change detection.
- Unnecessary component re-rendering.
- Memory leaks.
- Unnecessary network requests.
- Blocking operations.

Do not optimize prematurely.

Prioritize measurable or clearly identifiable performance problems.

## 9. Testing Review

Verify:

- New functionality has appropriate tests.
- Modified functionality has updated tests.
- Bug fixes include regression tests.
- Important business rules are covered.
- Error scenarios are tested.
- Edge cases are considered.
- Tests verify behavior rather than implementation details.
- Tests are deterministic.
- Existing tests have not been weakened.
- Test coverage is meaningful.

Run relevant tests whenever possible.

Do not claim tests passed without actually executing them.

## 10. Documentation Review

Verify:

- Documentation reflects the actual implementation.
- API documentation is up to date.
- Configuration documentation is correct.
- Architecture documentation reflects significant changes.
- Examples are valid.
- No obsolete documentation remains.
- No secrets or sensitive information are included.

Documentation must not contradict the implementation.

## 11. Dependency and Configuration Review

Check:

- New dependencies are justified.
- Existing dependencies are reused when appropriate.
- No unnecessary packages are introduced.
- Dependency versions are compatible.
- Configuration changes are documented.
- No secrets are committed.
- Environment-specific values are handled correctly.
- Build and deployment configuration remains valid.

## 12. Review Findings and Severity

Classify findings by severity.

### CRITICAL

Issues that can cause severe security vulnerabilities, data loss or major system compromise.

Examples:

- Authentication bypass.
- Exposure of sensitive credentials.
- Destructive data operations without safeguards.

Action: Must be fixed before completion.

### HIGH

Issues that can cause significant functional failures, security problems or data integrity violations.

Examples:

- Missing authorization checks.
- Incorrect business calculations.
- Serious race conditions.
- Incorrect transaction handling.

Action: Must be fixed before completion.

### MEDIUM

Issues that negatively affect maintainability, reliability or performance.

Examples:

- Inefficient database queries.
- Missing important error handling.
- Duplicated business logic.
- Missing relevant tests.

Action: Fix before completion when related to the current task.

### LOW

Minor improvements and non-critical concerns.

Examples:

- Naming improvements.
- Small readability improvements.
- Minor code organization issues.

Action: Fix when reasonable without expanding the scope unnecessarily.

## 13. Review Process

After implementing a task, follow this process:

1. Inspect all modified and created files.
2. Review the complete diff.
3. Check correctness and business logic.
4. Check architecture and maintainability.
5. Perform a security review.
6. Review performance-sensitive code.
7. Review tests and test coverage.
8. Review documentation.
9. Build affected projects.
10. Run relevant tests.
11. Fix identified issues.
12. Review the final diff again.

Repeat the review after significant corrections.

Do not modify unrelated files during the review.

## 14. Reporting

At the end of every task, provide a code review summary.

Use the following structure:

### Code Review Summary

**Overall result:**
APPROVED / APPROVED WITH WARNINGS / CHANGES REQUIRED

**Files reviewed:**
List the reviewed files.

**Findings:**
List identified issues, including severity and file references.

**Corrections:**
Describe issues fixed during the review.

**Security:**
Summarize security-related findings.

**Performance:**
Summarize relevant performance findings.

**Tests:**
List executed tests and their results.

**Documentation:**
List documentation changes or confirm that no updates were necessary.

**Remaining risks:**
List known issues or limitations.

If no issues were found, explicitly state that no significant issues were identified.

Never report APPROVED when unresolved CRITICAL or HIGH issues remain.

## 15. Final Quality Gate

A task can be considered complete only when:

- Requirements are satisfied.
- Implementation follows project architecture.
- No unresolved critical or high-severity issues remain.
- Security has been reviewed.
- Relevant tests have been executed.
- Relevant documentation has been updated.
- Build succeeds, or any build limitation is explicitly reported.
- Final changes have been reviewed.

Correctness, security and maintainability take priority over implementation speed.