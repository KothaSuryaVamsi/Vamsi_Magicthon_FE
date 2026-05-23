# Skill: Spec-Driven Design Review

## Purpose

A systematic methodology for reviewing design documents and implementation task plans before code is written. Every check was derived from a real bug pattern that survived multiple review passes and was caught late — either by a separate reviewer or by automated analysis.

This skill is project-agnostic. It applies to any system where a design document describes components, data models, algorithms, and API contracts that will be implemented from the spec.

---

## Applicability Guide

Not every check applies to every design. Use this guide to decide which checks to run.

| Design characteristic | Applicable checks | Skip |
|---|---|---|
| Single component, no DTOs crossing boundaries | 2, 3, 4, 7 | 1 (no cross-boundary values) |
| No batch/multi-input queries | 1, 2, 3, 4, 6, 7 | 5 (no multi-input patterns) |
| No pseudocode in the design doc | 1, 2, 3, 5, 6, 7 | 4 (no pseudocode to diff) |
| No external data calls (pure computation) | 1, 2, 3, 4, 7 | 5, 6 (no queries or round-trips) |
| CRUD API with no multi-hop traversal | 1, 2, 3, 6, 7 | 4, 5 (no algorithms or batch queries) |
| Event-driven pipeline (no request/response) | 1, 2, 3, 7 | 5, 6 (no queries); 4 only if pseudocode exists |
| Full system design (API + data layer + algorithms) | **All 7** | None |

**Rule of thumb:** If the design has models that cross component boundaries, run Check 1. If it has contracts, run Check 2. If it has types with defaults, run Check 3. Always run Check 7 — every system has fallback paths.

---

## Early-Phase Design Pattern Review

Before running the 7 mechanical checks, review the design's architectural choices. Catching a wrong pattern early saves more time than catching a field-level bug late.

### SOLID Principle Violations

| Principle | Red flag in the design | What to ask |
|---|---|---|
| **Single Responsibility** | A class that handles HTTP, business logic, AND data access | "Can I describe this class's job in one sentence without 'and'?" |
| **Open/Closed** | Adding a new variant (node type, event type, strategy) requires modifying existing classes | "If I add a new variant next month, which existing files do I touch?" If the answer is more than a factory/registry, the design isn't closed for modification. |
| **Liskov Substitution** | An interface implementation that throws `UnsupportedOperationException` for some methods, or behaves differently based on runtime type checks | "Can I swap any implementation of this interface without the caller knowing?" |
| **Interface Segregation** | A client interface that has both read and write methods, but some consumers only read | "Does any consumer depend on methods it never calls?" |
| **Dependency Inversion** | A high-level component that imports a low-level implementation class directly (e.g., strategy imports Neptune driver) | "Does the business logic depend on abstractions or on concrete infrastructure?" |

### Design Pattern Fitness

| Pattern in the design | When it's the right choice | Red flag it's the wrong choice |
|---|---|---|
| **Strategy + Factory** | Multiple variants of the same operation, selected at runtime by a discriminator (e.g., node type → traversal logic) | Only 1-2 variants exist and are unlikely to grow. The pattern adds indirection without extensibility benefit. |
| **Chain of Responsibility** | Multiple resolution/fallback steps tried in priority order, where each step is independent and self-contained | Steps have dependencies on each other's output (not a chain — it's a pipeline). Or there's only one step (just use an if-statement). |
| **Builder + Value Object** | Immutable DTOs with many optional fields, constructed in different contexts | Mutable state is needed (use `@Data` or a mutable builder). Or the object has 2-3 fields (a constructor is simpler). |
| **Template Method** | Base class provides reusable steps, subclasses compose them differently | Subclasses override most of the base class's methods (inheritance is wrong — use composition). Or the "reusable steps" are only used by one subclass. |
| **Dependency Injection** | Components with external dependencies (database, cache, service clients) that need to be swapped for testing | Pure utility classes with no dependencies (static methods are simpler). Or the DI framework adds startup cost that matters (e.g., Lambda cold start — consider compile-time DI like Dagger). |
| **Sealed Interface / Discriminated Union** | A fixed set of operation types that must be exhaustively handled | The set of types is open-ended and grows frequently (use an interface + registry instead). |

### Architecture Smell Checks

| Smell | What to look for | Question to ask |
|---|---|---|
| **Leaking abstraction** | A "generic" method that has parameters only one caller uses, or a repository method that encodes strategy-specific logic | "If I remove this caller, does this method's signature still make sense?" |
| **Shared mutable state** | A model annotated `@Data` (mutable) that's passed across component boundaries | "Can two components modify this object concurrently? Should this be `@Value` (immutable) instead?" |
| **God module** | A DI module that binds 20+ classes, or a single package with 15+ classes | "Can this be split into cohesive sub-modules?" |
| **Circular dependency** | Package A depends on Package B which depends on Package A | "Which shared models should be extracted to a third package?" |
| **Over-abstraction** | An interface with exactly one implementation and no test double | "Will there ever be a second implementation? If not, the interface adds indirection without value." Exception: if the interface enables testing with mocks/stubs, it's justified. |

---

## The 7 Mechanical Checks

Run in order. Each check has one question to ask for every relevant element. Do not skip elements.

### Check 1: Can every produced value reach its consumer?

For every value that originates in one component and is consumed in another, trace it through every intermediate model and verify it arrives.

**How:**
1. List every DTO/model that crosses a component boundary
2. For each field on the producing side, find the corresponding field on the consuming side
3. If a field exists on the producer but not on any intermediate or consuming model, the value is lost

**Bug pattern:** A resolver produces a 4-field result. The filter object between the resolver and the database client only has 3 of those fields. The 4th field's value never reaches the database query.

---

### Check 2: Does every implementation satisfy its contract?

For every method with a postcondition, correctness property, or Javadoc guarantee, verify the implementation actually produces the guaranteed result.

**How:**
1. List every formal contract (postcondition, property, Javadoc promise)
2. Find the code/pseudocode that fulfills it
3. Ask: "does this code actually produce what the contract promises, for all inputs?"

**Bug pattern:** A method's contract says "returns per-direction count." The implementation uses a direction-agnostic query that returns the total across all directions. The contract is violated but the code compiles fine.

---

### Check 3: Does the type system enforce every constraint?

For every field on every model, ask two questions:
1. Can this type represent every state the business logic needs?
2. Does this type prevent invalid values?

**How:**
1. For every field with a "default when absent" semantic, check if the type can distinguish "absent" from "explicitly set to the default value"
2. Primitives (`boolean`, `int`, `long`) cannot represent "absent" — they have implicit defaults (false, 0, 0L)
3. If the business logic needs 3 states (true/false/absent), use a boxed type or `@Builder.Default`
4. For every "this field is ignored" comment, check if the type still requires the field — if so, the API is misleading

**Bug pattern:** A `boolean` field defaults to `false` via Lombok `@Builder`. The design says "default varies by context." Callers who don't set the field get `false` instead of the context-dependent default. The type has 2 states but the business logic needs 3.

---

### Check 4: Does every pseudocode block match its component code?

For every algorithm in the pseudocode section, diff it against the corresponding component code in the same document.

**How:**
1. For each step in the component code, find the corresponding pseudocode step
2. If the code has a step the pseudocode doesn't, the pseudocode is stale
3. If the pseudocode has a step the code doesn't, the code is incomplete
4. Pay special attention to: remapping logic, default resolution, fallback paths, direction overrides

**Bug pattern:** The component code was updated to add a remapping step (e.g., translating one ID type to another for a specific node type). The pseudocode was not updated. An implementer following the pseudocode skips the remapping.

---

### Check 5: Does every multi-input query pattern scope correctly?

For every query pattern that operates on multiple inputs (batch queries, multi-key lookups), verify that filters and limits scope per-input, not globally.

**How:**
1. Find every batch/multi-input query pattern
2. Check if `.limit()`, `.filter()`, or `.where()` appears after the multi-input start
3. If per-input scoping is intended, verify the query structure enforces it (e.g., `flatMap` in Gremlin, subquery in SQL, per-key iteration in DynamoDB)
4. A global limit on a multi-input query means the first inputs consume the budget and later inputs get nothing

**Bug pattern:** A batch query fetches edges for 50 nodes with a global `.limit(100)`. The first node has 100 edges and consumes the entire limit. The remaining 49 nodes return nothing.

---

### Check 6: Are there duplicate calls for the same data?

Trace the full call sequence for each request path and check for redundant fetches of the same resource.

**How:**
1. Pick 3 representative request scenarios
2. Walk each through every component, listing every external call (database, cache, service) in order
3. Flag any resource fetched more than once in the same request

**Bug pattern:** A resolver calls `exists(id)` to validate, then the handler calls `get(id)` to fetch the same resource. Two round-trips for one resource. The resolver should call `get(id)` directly and use the result for both validation and data.

---

### Check 7: Is every fallback/default path safe for all downstream consumers?

For every method with a fallback, default, else branch, or catch block, trace the returned value to every downstream consumer and verify it's safe.

**How:**
1. Find every `else`, `default`, `orElse`, catch, or fallback return
2. Trace the returned value to every place it's used downstream
3. Ask: "if this fallback fires, does the consumer handle it correctly, or does it silently produce wrong results?"
4. Prefer fail-fast (throw) over silent fallback when the fallback value could be misinterpreted

**Bug pattern:** A filter-builder's fallback returns the original unmodified filter. The original filter has a query type that's wrong for the downstream consumer. The consumer silently executes the wrong query type and returns incorrect results. No error, no log, just wrong data.

---

## Cross-Document Consistency Checks

After the 7 mechanical checks, verify consistency across all documents in the spec.

### Design ↔ Pseudocode
- Every behavioral claim in prose has a corresponding pseudocode line
- Every pseudocode step matches the component code in the same document

### Design ↔ API Contract
- Every request parameter matches (name, type, default, optionality)
- Every response field matches (name, type, nullability)
- Every "present on" / "available when" qualifier matches the actual conditional logic in the data layer
- Every example uses correct field types (int vs string, null vs absent, array vs single)

### Design ↔ Implementation Tasks
- Every component has a task
- Every model has a task
- Every non-obvious behavior (remapping, masking, resolution, fallback, default resolution) has explicit implementation instructions in a task
- Every glue step between components has a task (translating one model to another, attaching metadata, masking fields)

### Design ↔ Data Layer Source Code
- Every data direction matches (who is source, who is target)
- Every property name matches (use constants from the data layer, not hardcoded strings)
- Every ID format matches (including normalization like lowercase/trim)
- Every partition key / composite key format matches

---

## Common Bug Patterns

Abstract patterns that recur across design reviews. Check for these explicitly.

| # | Pattern | What to look for |
|---|---|---|
| 1 | **Primitive default mismatch** | Field where Lombok/language default (false/0/null) differs from business default. Especially dangerous when the business default varies by context. |
| 2 | **Missing field on intermediate DTO** | Value produced in component A, consumed in component C, but the DTO between them doesn't carry it. The value is silently lost. |
| 3 | **Asymmetric handling** | An operation has incoming/outgoing (or read/write, or create/update) variants. One variant has logic the other doesn't. Check every symmetric pair. |
| 4 | **Pseudocode drift** | Component code was updated but pseudocode wasn't (or vice versa). The two diverge silently. Implementers follow whichever they read first. |
| 5 | **Global vs per-item scope** | A limit, filter, or constraint applied after a multi-item operation scopes globally instead of per-item. First items consume the budget. |
| 6 | **Redundant round-trip** | Same resource fetched twice in the same request path — once to validate, once to use. Combine into one call. |
| 7 | **Unsafe fallback** | Fallback returns a value that's technically valid but semantically wrong for downstream consumers. Prefer fail-fast over silent wrong results. |
| 8 | **"Always present" lie** | API contract says a field is always present, but the data layer conditionally omits it. Consumers assume non-null and NPE at runtime. |
| 9 | **Comment-enforced constraint** | A constraint exists only as a comment ("this field is ignored", "caller must do X"). The type system doesn't enforce it. Callers violate it. |
| 10 | **Stale query pattern** | A query pattern in the design doc doesn't match the method contract it's supposed to implement. The pattern was written for an earlier version of the contract. |
| 11 | **Unbounded no-filter path** | A query that works correctly when scoped by an ID (explicit filter) but returns unbounded results when no ID is provided (default/latest path). The "no ID" path needs its own resolution step to find the latest ID before querying. Trace every strategy with ZERO filter parameters, not just with explicit IDs. |
| 12 | **"Always present" contradiction** | A property description says "always present" but examples in the same document show it absent for certain subtypes. Cross-check every "always" / "all" claim against every example in the document. |
| 13 | **Wrong resolution source** | Multiple data sources carry the same resolution field (e.g., both edge A and edge B have `latestId`). The design picks source A and falls back to source B. But source B has a strictly stronger existence guarantee (B always exists when A exists, but not vice versa). Use B as the primary — eliminates the fallback branch entirely. Ask: "which source is guaranteed to exist in ALL states of this entity's lifecycle?" |
| 14 | **Duplicated infrastructure implementation** | Two classes implement the same database/service operations (one in a shared library, one in the consuming package) with different cross-cutting concerns (retry, tracing, error mapping). The duplicate misses concerns the original has. Ask: "Is there already an implementation of this in a shared library? If so, why isn't it being reused?" |
| 15 | **Convention drift in new code** | New code in an existing codebase doesn't follow established patterns (interface+impl for services, dedicated constants classes, enum-based log/error messages). The new code works but creates two conventions. Ask: "How does the existing codebase do this?" before writing any new class. Check: services/ for interface pattern, constants/ for constant classes, existing handlers for constant reuse. |

---

## Review Process

1. **Read the data layer code first.** It is the source of truth for the data model. Every direction, property name, ID format, and key structure must match between the design and the data layer.

2. **Review architecture choices early.** Check SOLID principles, design pattern fitness, and architecture smells before diving into field-level checks. A wrong pattern is harder to fix than a missing field.

3. **Run applicable mechanical checks.** Use the Applicability Guide to decide which of the 7 checks to run. Apply each selected check to every field, every method, every return path.

4. **Trace 3+ end-to-end requests per strategy.** Pick representative scenarios that exercise different code paths. **Critical: for every strategy, trace at least one scenario with NO filter parameters (no executionId, no automationExecutionId) — the "simple click" path.** This is where unbounded queries hide. Walk each through every component. List every external call. Check for duplicates.

5. **Cross-check all documents.** Every claim in one document must be consistent with all others. Pay special attention to "present on" qualifiers, default values, and conditional behavior.

6. **Ask "how can this break?" for every line.** Not "does this look right?" (confirmation bias). Ask "what input, state, or timing would make this produce wrong results?" (falsification).

7. **Check every fallback path.** The happy path is usually correct. Bugs hide in else branches, catch blocks, default cases, and empty-collection handling.

---

## Confidence Scoring

After completing all checks, assign a confidence score:

| Score | Meaning | Action |
|---|---|---|
| 100% | All applicable checks pass, all cross-doc checks pass, end-to-end traces clean, zero findings | Ship it |
| 95-99% | All checks pass, one theoretical edge case noted | Ship with edge case documented |
| 90-94% | One minor doc consistency issue | Fix and re-verify affected section |
| 80-89% | One real bug in pseudocode, model, or contract | Fix, re-run all checks on affected components |
| <80% | Multiple bugs or a structural issue | Fix all, re-run full review from scratch |

---

## Anti-Patterns in Review Methodology

Patterns in the reviewer's own behavior that cause misses. Watch for these in yourself.

| Anti-pattern | What happens | Fix |
|---|---|---|
| **Confirmation reading** | Reading to confirm "this looks right" instead of to falsify "how can this break" | For every line, ask "what state makes this wrong?" |
| **Happy-path-only tracing** | Verifying the main code path but not fallbacks, defaults, empty results, or error paths | Explicitly list every else/default/catch and trace each |
| **Definition-only verification** | Checking that a method/field exists but not that it works end-to-end | Trace every value from producer to final consumer |
| **Spot-checking call sites** | Verifying 4 out of 5 call sites of a shared method and missing the 5th | List ALL call sites, verify ALL of them |
| **Trusting prose over code** | Prose says "X happens" — accepting it without verifying the pseudocode/code implements X | For every prose claim, find the exact line that implements it |
| **Single-iteration review** | Running checks once and declaring done | Run checks, fix findings, re-run on fixed version. Repeat until zero findings on a clean pass. |
| **Pattern worship** | Applying a design pattern because it's "best practice" without checking if the problem warrants it | Ask "what happens if I use a simpler approach?" If the answer is "nothing bad," the pattern is over-engineering. |


---

## New Patterns from Graph Query API Review (2026-05)

### Bug Patterns 16–21

| # | Pattern | What to look for |
|---|---|---|
| 16 | **Gremlin barrier step ordering** | `.count()` is a reducing barrier step — it collapses the traversal to a single `Long`. Any `.has()` / `.or()` / `.filter()` applied AFTER `.count()` operates on the `Long`, not on edges. Filters silently do nothing. Always apply all filters BEFORE `.count()`. Same applies to `.sum()`, `.max()`, `.min()`. Ask: "Is there a reducing step between the edge traversal and the filter?" |
| 17 | **Inconsistent ordering across paginated pages** | Keyset pagination requires the SAME ordering on every page. If page 1 uses `order().by(time, desc)` but page 2+ uses `order().by(T.id, asc)` (because the cursor is ID-based), the cursor from page 1 is meaningless under page 2's ordering. Duplicates and missing results guaranteed. Ask: "Is the ordering field the same as the cursor field on ALL pages including page 1?" |
| 18 | **`String.valueOf(null)` in comparators** | `String.valueOf(null)` returns the literal string `"null"`, which lexicographically sorts AFTER all ISO 8601 timestamps (`'n' > '2'`). In a `maxBy` comparator, a null value wins over real values — wrong result, no error. Use `""` (empty string) as the null fallback so nulls sort BEFORE real values. Ask: "Does any comparator use `String.valueOf()` on a nullable field?" |
| 19 | **Observability black box** | A component layer (e.g., strategy layer) has zero logging. The layers above (controller, service) and below (client) log, but the middle layer is invisible. When a wrong result is returned, there's no log trail showing what the strategy decided — which parent it picked, which siblings it expanded, which nodes it skipped. Ask: "If this component returns a wrong result, can I diagnose it from logs alone without reading code?" |
| 20 | **Root method doesn't tell the story** | A composition method has inline logic blocks (5+ lines of if/else that compute intermediate values) mixed with delegation calls. The reader must parse the inline block before seeing the overall flow. Extract inline resolution/computation into named private methods so the root reads like a sentence: resolve → check → fetch → assemble → return. Ask: "Can I understand what this method does in 10 seconds?" |
| 21 | **Per-direction cursor applied to both directions** | Pagination cursor generated from one direction's results is meaningless for the other direction. If `direction=BOTH` and `pageKey` is present, the cursor was from INCOMING or OUTGOING — applying it to both produces wrong results. Either reject `pageKey` with `direction=BOTH`, or maintain separate per-direction cursors. Ask: "When direction=BOTH, which direction does the cursor belong to?" |

### Review Methodology Learnings

| Learning | Context |
|---|---|
| **Run static analysis findings through the same review rigor.** AutoSDE caught 2 High bugs (barrier step ordering, pagination inconsistency) that manual review missed. Static analysis tools see Gremlin semantics that human reviewers skip. Always cross-reference automated findings — don't dismiss them as false positives without verifying. |
| **Mock chains don't enforce runtime semantics.** Unit tests with mocked Gremlin chains pass even when the query is semantically wrong (e.g., `.count()` before filters). The mock doesn't know that `.count()` is a barrier step. Integration tests against a real Neptune/TinkerGraph instance are needed for query correctness. |
| **Check `Locale.ROOT` on every `toUpperCase`/`toLowerCase`.** Turkish locale produces `İ` instead of `I`. One missed call site breaks the feature for Turkish users. Grep for all case conversion calls and verify `Locale.ROOT` on each. |
| **Trace the wiring, not just the logic.** All business logic can be correct but the feature is unreachable if the handler isn't registered, the module isn't installed, or the endpoint constant doesn't exist. Check the entrypoint file as part of every review. |
| **Verify observability contract against design.md.** If the design specifies log points, verify they exist in code. Zero logging in a layer is a finding, not an oversight to ignore. |
