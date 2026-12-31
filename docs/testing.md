# Testing Guidelines

## 1. General Principles

Tests are an essential part of every implementation.

- Test observable behavior, not implementation details.
- Test business requirements and expected outcomes.
- Prefer meaningful assertions over high code coverage.
- Keep tests independent and deterministic.
- Avoid unnecessary mocking.
- Test success, failure and edge cases.
- Never remove or weaken tests to hide implementation problems.
- Never skip failing tests without explicit justification.

A test must provide real confidence that the application behaves correctly.

## 2. Testing Strategy

Use three complementary testing levels.

### Unit Tests

Test individual units of functionality:

- Business rules.
- Domain logic.
- Validation.
- Data transformations.
- Utility functions.
- Application services.

Unit tests should be fast and independent of external infrastructure.

### Integration Tests

Test interactions between components:

- API endpoints.
- Database operations.
- Entity Framework Core mappings.
- Authentication and authorization.
- Dependency injection.
- External integration boundaries.

Use real infrastructure components where practical.

### End-to-End Tests

Test complete user workflows.

Prioritize:

- Authentication.
- User registration.
- Critical business workflows.
- Important CRUD operations.
- Authorization.
- Critical validation scenarios.

Do not use E2E tests as a replacement for unit and integration tests.

## 3. Angular Testing

Use the testing framework already established in the project.

Recommended tools include:

- Vitest or Jest.
- Angular Testing Utilities.
- Playwright or Cypress for E2E tests.

### Component Tests

Verify:

- Component rendering.
- User interactions.
- Inputs and outputs.
- Conditional rendering.
- Loading and error states.
- Form validation.
- Accessibility-related behavior.

Test public behavior rather than private implementation details.

### Service Tests

Verify:

- API endpoint usage.
- Request parameters and payloads.
- Response transformations.
- Error handling.
- State management.
- Cleanup and subscription behavior.

Use Angular HTTP testing utilities for HTTP mocking.

### Signals and State Management

Verify:

- Initial state.
- State transitions.
- Computed values.
- Updates triggered by user actions.
- Asynchronous success and failure scenarios.

### Forms

Verify:

- Required fields.
- Invalid and valid values.
- Boundary conditions.
- Cross-field validation.
- Submission behavior.
- Validation messages.

## 4. .NET Testing

Use the testing framework already established in the project.

Recommended tools:

- xUnit or NUnit.
- FluentAssertions or standard assertions, respecting project conventions and licensing.
- NSubstitute or Moq.
- WebApplicationFactory.
- Testcontainers.

### Unit Tests

Verify:

- Domain business rules.
- Application use cases.
- Validation.
- Service behavior.
- Data transformations.
- Error conditions.
- Boundary conditions.

Use mocks or fakes for external dependencies where appropriate.

### API Integration Tests

Use WebApplicationFactory where appropriate.

Verify:

- HTTP status codes.
- Response payloads.
- Request validation.
- Authentication.
- Authorization.
- Error responses.
- Serialization.
- Dependency injection.

### Database Integration Tests

Verify:

- Entity mappings.
- Relationships.
- Constraints.
- Transactions.
- Queries.
- Persistence behavior.
- Database migrations where appropriate.

Prefer testing against the same database engine used in production.

Avoid treating EF Core InMemory as a replacement for relational database integration tests.

## 5. Test Naming and Structure

Use descriptive test names.

Preferred naming convention:

MethodName_Scenario_ExpectedBehavior

Examples:

GetCustomerAsync_WhenCustomerExists_ReturnsCustomer

GetCustomerAsync_WhenCustomerDoesNotExist_ReturnsNull

CreateOrderAsync_WhenStockIsInsufficient_ThrowsBusinessException

Use Arrange, Act, Assert:

// Arrange
var customerId = Guid.NewGuid();

// Act
var result = await service.GetByIdAsync(customerId);

// Assert
Assert.NotNull(result);
Assert.Equal(customerId, result.Id);

Keep each test focused on one behavior.

## 6. Edge Cases and Error Scenarios

Consider relevant scenarios:

- Null and empty values.
- Invalid input.
- Missing entities.
- Duplicate operations.
- Unauthorized access.
- Insufficient permissions.
- Network failures.
- Database failures.
- Concurrent modifications.
- Boundary values.
- Unexpected external responses.

Prioritize scenarios based on business impact and risk.

## 7. Test Data and Isolation

- Use dedicated test data.
- Never depend on production data.
- Ensure tests do not depend on execution order.
- Clean up test data when necessary.
- Prefer deterministic fixtures.
- Avoid shared mutable state.
- Never use production credentials or secrets.
- Use unique identifiers where necessary.

## 8. Test Coverage

Code coverage is a supporting metric, not the primary measure of test quality.

Prioritize:

- Business-critical functionality.
- Complex business rules.
- Security-sensitive functionality.
- Validation.
- Error handling.
- Important integration boundaries.

Do not create meaningless tests just to increase coverage.

## 9. Test Execution

After implementing changes:

1. Run relevant unit tests.
2. Run relevant integration tests.
3. Run E2E tests when critical workflows are affected.
4. Build affected projects.
5. Investigate all failures.
6. Verify tests are deterministic.
7. Review test output and warnings.

Never claim tests passed unless they were actually executed successfully.

If tests cannot be executed, explicitly explain why.

Never hide failing tests.

## 10. Regression Testing

When fixing a bug:

1. Understand the root cause.
2. Create a test reproducing the bug.
3. Verify that the test fails before the fix, whenever practical.
4. Implement the fix.
5. Verify that the test passes.
6. Run related regression tests.

Prevent the same bug from being reintroduced.

## 11. Test Quality Anti-Patterns

Avoid:

- Testing private implementation details.
- Excessive mocking.
- Multiple unrelated responsibilities in one test.
- Assertions that verify nothing meaningful.
- Arbitrary sleeps and timeouts.
- Shared mutable test state.
- Flaky tests.
- Tests dependent on execution order.
- Catching and ignoring exceptions.
- Duplicating scenarios unnecessarily.
- Disabling tests to make CI pass.

## 12. Definition of Done

A task is not complete until relevant tests have been created or updated.

Before finishing:

- Verify new functionality has appropriate tests.
- Update tests for modified functionality.
- Add regression tests for bug fixes.
- Execute relevant tests.
- Investigate failures.
- Ensure no tests were unnecessarily removed or weakened.

At the end of each task, report:

- Tests created or modified.
- Test types (unit, integration, E2E).
- Tests executed.
- Execution results.
- Known gaps in test coverage.