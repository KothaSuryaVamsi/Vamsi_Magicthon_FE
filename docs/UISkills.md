
# Skill: UI Development & Review

## Purpose

A systematic methodology for developing and reviewing UI features in component-based frontend applications (React, Vue, Angular, Svelte, etc.). Every rule was derived from a real bug pattern that survived multiple review passes — caught late by a separate reviewer, automated analysis, or production incident.

This skill is project-agnostic. It applies to any frontend system where components render UI, manage state, and communicate with APIs or data layers.

---

## Applicability Guide

Not every check applies to every change. Use this guide to decide which checks to run.

| Change characteristic | Applicable checks | Skip |
|---|---|---|
| Pure presentational component (no state, no API) | 1, 4 | 2, 3, 5 (no state or data) |
| State management change (Redux/Zustand/Context) | 2, 3, 5 | 4 (no interaction change) |
| New interactive feature (expand/collapse, selection) | All 5 | None |
| API integration (fetch, mutation, subscription) | 2, 3, 5 | 4 (unless interaction triggers API) |
| Styling/layout only | 1 (verify props reach styled elements) | 2, 3, 4, 5 |
| Full feature (UI + state + API + interactions) | **All 5** | None |

**Rule of thumb:** If the change touches state, run Checks 2 and 3. If it touches interactions, run Checks 4 and 5. Always run Check 1 — every component has props.

---

## Component Design Rules

1. **Components must be as small as possible** — A component should do ONE thing. If it renders UI, it should not compute data. If it manages state, extract it to a custom hook.
2. **Extract custom hooks when logic grows** — If a component has more than 4-5 state/effect/memo hooks or complex computations, extract them into a `useXxx` custom hook. The component should only call the hook and render.
3. **Avoid prop drilling** — Prefer a state management solution (Redux, Zustand, Context, Jotai, etc.) over passing data through 3+ levels of props. The child that needs the data should read it directly from the store.
4. **Props are for parent-child configuration only** — Use props for: callbacks (`onClose`, `onChange`), display variants (`variant`, `size`), or data that only the parent knows (route params, layout context). Use shared state for: selection state, expansion state, view settings, or any data multiple components need.
5. **Max ~100 lines per component file** — If a component exceeds this, split it. Extract sub-components, custom hooks, or utility functions into separate files.
6. **Custom hook naming** — `useXxx` pattern. Each hook encapsulates one concern (e.g., `useSelection`, `useExpansion`, `useDetailData`, `usePagination`).
7. **No business logic in JSX** — Ternaries for simple show/hide are OK. Multi-line computations, `.find()`, `.filter()`, `.map()` chains must be in variables or hooks above the return statement.
8. **One component per file** — File name matches component name. Use consistent export style (default or named) across the project.

---

## State Management Rules

1. **Shared state belongs in a store** — Any state accessed by 3+ components belongs in a centralized store (Redux, Zustand, Context, Jotai, Recoil, etc.).
2. **Never store derived data in the store** — Compute it via memoization (`useMemo`, selectors, computed properties) from source state. Stored derived data becomes stale.
3. **Read state directly where needed** — Don't pass store state as props through intermediaries. Use selectors/hooks directly in the consuming component.
4. **Pending action pattern** — When an action needs to execute after the next render, use `useRef` + `useEffect`, not `setTimeout` in the dispatch. Timeouts are fragile and race-prone.
5. **Single source of truth** — One place computes each piece of data. No duplicate computations across components. If two components need the same derived value, extract it to a shared selector or hook.

---

## File & Code Organization

1. **Feature folder structure** — Each feature has: `components/`, `hooks/`, `utils/`, `store/` (or `state/`), `types/`, `constants/`, `styles/`, `tests/`.
2. **Utility functions are pure** — No framework hooks, no side effects. Testable in isolation with plain unit tests.
3. **Data providers** — Single file that exports the active data source. Toggle between API/mock in one place. Components never import API clients directly.
4. **Types/interfaces** — Co-located with the data they describe, or in a shared `types/` folder. Prefer interfaces for object shapes, types for unions/intersections.
5. **Styles** — One style file per feature or component. Use CSS custom properties (variables) for theming. Use CSS Modules, styled-components, or utility classes consistently — don't mix approaches within a project.

---

## The 5 Mechanical Checks

Run on every change. Each check has one question to ask for every relevant element. Do not skip elements.

### Check 1: Does every prop reach its consumer?

For every prop passed from parent to child:

1. It's in the interface/type definition
2. It's destructured in the component
3. It's actually used in the render/logic
4. Its type matches what the parent passes (no implicit `any`)

**Bug pattern:** Parent passes `onSelect` callback. Child defines it in the interface but never calls it. The feature appears wired up but clicking does nothing.

---

### Check 2: Does every state change trigger the correct re-render?

For every state update (dispatch, setState, store mutation):

1. Which selectors/subscriptions/memos depend on it?
2. Does the component that needs to update actually subscribe to that state?
3. Are memoization dependency arrays complete?
4. Does the state update produce a new reference (objects/arrays) or mutate in place?

**Bug pattern:** A Redux selector returns `state.items` (same reference after an in-place sort). The component doesn't re-render because the reference didn't change. Use `[...state.items].sort()` to produce a new array.

---

### Check 3: Does every dynamic computation use current data?

For every memoized value or callback:

1. List all external values it reads (state, props, refs, closures)
2. Verify ALL are in the dependency array
3. Check for stale closures in callbacks passed to children or event listeners
4. Verify refs are read inside effects, not captured in closures

**Bug pattern:** A `useCallback` captures `selectedId` from render scope but doesn't list it in deps. When selection changes, the callback still uses the old `selectedId`. The click handler operates on stale data.

---

### Check 4: Is every interaction handled correctly?

For every interactive element (button, link, toggle, input, drag target):

1. Click/change handler exists and does the right thing
2. Hover/focus states are correct (enabled/disabled styling)
3. Disabled elements can't be interacted with (not just styled differently)
4. Events don't bubble unexpectedly (e.g., clicking a button inside a clickable row)
5. Loading states prevent double-submission

**Bug pattern:** A delete button inside a table row. Clicking delete also triggers the row's `onClick` (navigation). The item is deleted AND the user navigates to a now-deleted resource. Fix: `e.stopPropagation()` on the button handler.

---

### Check 5: Does every expand/collapse/toggle preserve correct state?

For every stateful UI toggle (accordion, panel, dropdown, modal, tab):

1. Toggle on — verify correct state and UI
2. Toggle off — verify state is cleaned up (no orphaned subscriptions, no stale data)
3. Re-toggle — verify same behavior as first toggle (no accumulated state)
4. Rapid toggle — verify no race conditions or flickering
5. Toggle while loading — verify graceful handling

**Bug pattern:** Expanding a detail panel fetches data. Collapsing doesn't cancel the fetch. Re-expanding starts a new fetch. The first fetch resolves and overwrites the second fetch's loading state. User sees stale data from the first expansion.

---

## Constants & Magic Values

1. **Never hardcode strings or numbers in component/logic files** — Extract all magic values (API paths, thresholds, labels, dimensions, timeouts, keys) into a constants file.
2. **Naming convention** — Use UPPER_SNAKE_CASE: `DEBOUNCE_DELAY_MS`, `MAX_PANEL_WIDTH`, `API_BASE_URL`, `ANIMATION_DURATION_MS`.
3. **Location** — Feature-specific constants go in the feature folder. Shared constants go in `src/common/constants/` or `src/constants/`.
4. **No inline numbers in logic** — `setTimeout(() => ..., 400)` → `setTimeout(() => ..., ANIMATION_DURATION_MS)`.
5. **No inline string keys** — API field names, localStorage keys, query param names, event names should all be constants.
6. **Exception** — CSS values in style objects (padding, gap, flex) and obvious values like `0`, `1`, `true`/`false` are acceptable inline.

---

## Defensive Coding & Error Handling

1. **Never access properties on potentially undefined/null values** — Always use optional chaining (`?.`), nullish coalescing (`??`), or guard checks before accessing nested properties, array indices (`arr?.[0]`), or chained methods.
2. **Every API call must have error handling** — Wrap in try/catch or use error callbacks. On failure, show a user-facing notification (toast, banner, inline error). Never let an API failure crash the page or fail silently.
3. **Use a centralized notification system for errors** — Whether it's a toast library, flash messages, or a notification context — use one consistent pattern across the app for surfacing errors to users.
4. **Array operations must be guarded** — Before `.find()`, `.filter()`, `.map()`, `.some()`, `.flat()`, ensure the array exists: `(arr ?? []).map(...)` or `arr?.find(...)`.
5. **Never assume API response shape** — Always use optional chaining on response fields: `response?.data?.results ?? []`. APIs can return unexpected shapes, especially during version transitions.
6. **Wrap complex computations in try/catch** — Any memoized computation or utility function that processes external data (API responses, URL params, user input) should catch errors gracefully and return a safe default.
7. **The page must NEVER white-screen** — If a component throws, it should be caught by an Error Boundary or internal try/catch. Prefer showing degraded UI (empty state, fallback message) over crashing the entire page.

---

## Anti-Patterns to Avoid

| Anti-pattern | What happens | Fix |
|---|---|---|
| **Importing data providers in child components** | Hidden dependency, untestable, breaks data flow | Use store selectors or receive via props/context |
| **Storing derived state in the store** | Becomes stale after source changes | Compute in memoized selectors from source |
| **Inline computations in JSX props** | Unreadable, hard to debug, causes unnecessary re-renders | Extract to named variables above return |
| **Special-casing in styling logic** | Branches multiply, diverge over time | Use single generic function/map for all variants |
| **Multiple code paths for same behavior** | Expand vs click produce different results | Single function for all trigger paths |
| **God components (500+ lines)** | Hard to understand, modify, test | Split into sub-components + custom hooks |
| **Prop drilling through 3+ levels** | Fragile, verbose, hard to refactor | Use shared state management |
| **Reimplementing common utilities manually** | Bloated code, missed edge cases, inconsistency | Use established libraries (lodash, date-fns, usehooks-ts, etc.) |
| **Mutating state directly** | Re-renders don't trigger, stale UI | Always produce new references (spread, map, filter) |
| **Ignoring cleanup in effects** | Memory leaks, stale subscriptions, race conditions | Return cleanup function from every effect with subscriptions/timers |
| **Assuming previous edits persisted** | File changed between turns / deploys | Always read current state before modifying |

---

## Testing & Observability Rules

### Test IDs

- Every new interactive or identifiable element MUST have a `data-testid` attribute.
- Maintain test ID constants in a centralized file (e.g., `src/common/utils/TestIds.ts` or `src/test-utils/selectors.ts`).
- Use the constant in the component: `data-testid={TestIds.FEATURE.COMPONENT.ELEMENT}`.
- Naming convention: `FEATURE_NAME.COMPONENT_NAME.ELEMENT_NAME` (e.g., `DASHBOARD.DETAIL_PANEL.CLOSE_BUTTON`).
- This enables automated testing, accessibility tooling, and stable selectors for E2E tests.

### Analytics / Telemetry

- Every interactive element (buttons, links, toggles, selections) SHOULD record a telemetry event.
- Use a centralized analytics hook or service (e.g., `useAnalytics()`, `trackEvent()`).
- Event naming convention: `feature_component_action` (e.g., `dashboard_node_selected`, `settings_panel_closed`).
- This enables usage tracking, performance monitoring, and feature adoption metrics.
- Keep event recording in the handler, not in effects (avoids duplicate events on re-render).

### Accessibility

This application MUST be fully accessible and comply with **WCAG 2.1 AA** standards across all components.

#### General Principles

- Use your UI library's built-in accessibility features (e.g., Cloudscape is WCAG 2.1 AA compliant out of the box) — don't override or suppress their aria attributes.
- Use semantic HTML (`<button>`, `<nav>`, `<main>`, `<section>`, `<header>`, `<aside>`, `<footer>`) over generic `<div>` with click handlers.
- Every page MUST have a logical heading hierarchy (`h1` → `h2` → `h3`) — never skip levels.
- All images MUST have meaningful `alt` text (or `alt=""` for decorative images).
- Color MUST NOT be the only means of conveying information — use icons, text, or patterns alongside color.
- Minimum contrast ratio: 4.5:1 for normal text, 3:1 for large text (18px+ or 14px+ bold).

#### ARIA Attributes for Custom Components

For custom (non-library) components, ALL interactive elements MUST have appropriate `aria-` attributes:

- **Buttons**: `aria-label` or visible text content.
- **Toggles/checkboxes**: `aria-checked`, `aria-label`.
- **Expandable sections**: `aria-expanded`, `aria-controls`.
- **Modals/panels**: `aria-modal="true"`, `aria-labelledby`, `role="dialog"`.
- **Disabled elements**: `aria-disabled="true"` (not just the `disabled` HTML attribute for custom elements).
- **Loading states**: `aria-busy="true"`, `aria-live="polite"` for dynamic content updates.
- **Navigation landmarks**: `role="navigation"`, `aria-label` to distinguish multiple nav regions.
- **Error messages**: `aria-describedby` linking inputs to their error text, `aria-invalid="true"` on invalid fields.
- **Tabs**: `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected`.

#### Keyboard Navigation

- ALL focusable elements MUST be reachable via **Tab** (forward) and **Shift+Tab** (backward).
- ALL actionable elements MUST be activatable via **Enter** and/or **Space**.
- Custom dropdowns/menus MUST support **Arrow keys** for navigation, **Escape** to close.
- Focus MUST be visually indicated — never remove the focus outline without providing an alternative.
- Focus trapping MUST be implemented for modals and dialogs — Tab should cycle within the modal until dismissed.
- On modal close, focus MUST return to the triggering element.
- Skip navigation links MUST be provided for pages with repetitive header/nav content.

#### Testing Requirements

- Run automated a11y tools (axe-core, Lighthouse) on every page — these catch ~30% of issues.
- Manual screen reader testing (VoiceOver, NVDA, JAWS) MUST be performed for new features.
- Keyboard-only navigation MUST be tested for every interactive flow.
- Verify no content is lost or inaccessible at 200% browser zoom.

---

## Performance Rules

1. **Memoize expensive computations** — Use `useMemo` for any computation that iterates over large arrays, performs deep transformations, or runs on every render unnecessarily.
2. **Memoize callbacks passed to children** — Use `useCallback` for handlers passed as props to memoized children (`React.memo`). Without this, the child re-renders on every parent render.
3. **Virtualize long lists** — Any list/table with 100+ items should use virtualization (react-window, react-virtualized, TanStack Virtual, AG Grid, etc.). Rendering 1000 DOM nodes kills scroll performance.
4. **Lazy load heavy components** — Use `React.lazy()` + `Suspense` (or equivalent) for routes, modals, and panels that aren't visible on initial load.
5. **Avoid unnecessary re-renders** — Use React DevTools Profiler to identify components that re-render without visual change. Fix with `React.memo`, selector optimization, or state restructuring.
6. **Debounce user input** — Search inputs, resize handlers, scroll listeners should be debounced (150-300ms). Don't fire API calls on every keystroke.
7. **Cancel stale requests** — When a new request supersedes an old one (e.g., typing in search), cancel the previous request via AbortController or equivalent. Prevents race conditions where old responses overwrite new ones.

---

## Common Bug Patterns

| # | Pattern | What to look for |
|---|---|---|
| 1 | **Stale closure** | A callback or effect captures a value from a previous render. The dependency array is missing that value. |
| 2 | **Missing key in list** | `.map()` without a stable `key` prop. React can't track items — causes incorrect re-renders, lost input state, or duplicated elements. |
| 3 | **Mutated reference** | State updated via `state.push()` or `state.field = x` instead of producing a new object/array. Component doesn't re-render. |
| 4 | **Race condition on async** | Two async operations (fetches, timers) resolve in unexpected order. Later request resolves first, earlier request overwrites it. |
| 5 | **Memory leak in effect** | `useEffect` subscribes to an event/timer but doesn't return a cleanup function. On unmount, the handler fires on a dead component. |
| 6 | **Infinite render loop** | `useEffect` updates state that's in its own dependency array. Component re-renders → effect fires → state updates → re-render → ∞. |
| 7 | **Event bubbling** | Click on a nested element triggers parent's handler. User action has unintended side effects (navigation + deletion, selection + expansion). |
| 8 | **Uncontrolled to controlled** | Component starts with `undefined` value (uncontrolled) then receives a value prop (controlled). React warns and behavior is unpredictable. |
| 9 | **Layout shift on load** | Content pops in after async data loads, pushing other elements around. Reserve space with skeletons or fixed dimensions. |
| 10 | **Z-index war** | Multiple overlapping elements (modals, dropdowns, tooltips) fight for stacking order. Use a z-index scale system with defined layers. |
| 11 | **Hydration mismatch** (SSR) | Server-rendered HTML differs from client render (e.g., using `Date.now()` or `window` in render). Causes flicker or React warnings. |
| 12 | **Unguarded optional chain** | `data?.items.map(...)` — the optional chain stops at `data` but `.items` can still be undefined. Should be `data?.items?.map(...)` or `(data?.items ?? []).map(...)`. |

---

## Review Process

1. **Read the component tree first.** Understand the hierarchy: which component owns which state, which children consume which props/selectors. Draw the data flow mentally before reviewing logic.

2. **Run applicable mechanical checks.** Use the Applicability Guide to decide which of the 5 checks to run. Apply each selected check to every prop, every state update, every interaction.

3. **Trace 3+ user scenarios end-to-end.** Pick representative user flows that exercise different code paths:
   - Happy path (everything loads, user completes action)
   - Error path (API fails, invalid input, timeout)
   - Edge path (empty state, maximum data, rapid interactions)

4. **Check every fallback/default path.** The happy path is usually correct. Bugs hide in: empty arrays, null responses, loading states, error states, and "no data" conditions.

5. **Verify cleanup.** Every `useEffect` with a subscription, timer, or listener must return a cleanup function. Every modal/panel that fetches data must cancel on close.

6. **Ask "what if the user does this fast?"** — Rapid clicking, typing while loading, toggling while fetching, navigating away mid-operation. These reveal race conditions and missing guards.

7. **Check accessibility last.** After logic is correct, verify keyboard navigation, screen reader labels, and focus management. Accessibility bugs are easier to fix when the logic is stable.

---

## Anti-Patterns in Review Methodology

| Anti-pattern | What happens | Fix |
|---|---|---|
| **Happy-path-only testing** | Only verifying the success case, ignoring errors/empty/loading | Explicitly test: error, empty, loading, and rapid-interaction states |
| **Visual-only verification** | "It looks right" without checking state, re-renders, or data flow | Use DevTools (React, Redux, Network) to verify internal state matches UI |
| **Trusting TypeScript alone** | "It compiles, so it's correct" — types don't catch logic bugs | Types prevent shape errors, not behavioral errors. Trace logic manually. |
| **Reviewing in isolation** | Checking one component without understanding its context in the tree | Always check: who renders this? What props/state does it receive? Who consumes its output? |
| **Ignoring the network tab** | Not checking actual API calls, payloads, timing, duplicates | Open Network tab during every manual test. Check for duplicate calls, wrong payloads, missing error handling. |
| **Skipping mobile/responsive** | Only testing at desktop width | Resize to mobile breakpoints. Check overflow, truncation, touch targets, and layout shifts. |

---

## Confidence Scoring

| Score | Meaning | Action |
|---|---|---|
| 100% | Change compiles, verified in browser, all interactions work, edge cases handled | Ship |
| 95% | Compiles, verified, one minor edge case noted | Ship with note |
| 90% | Compiles but not verified visually or one untested path | Verify before shipping |
| 80-89% | Logic looks correct but complex interactions untested | Manual QA required |
| <80% | Uncertain about correctness or missing error handling | Fix, re-verify, re-review |

---

## Internationalization (i18n)

### General Principles

1. **No hardcoded user-facing strings** — ALL text visible to users (labels, messages, tooltips, placeholders, errors) MUST be externalized into translation files/resource bundles.
2. **Use an i18n library** — Use a standard solution (react-intl, i18next, vue-i18n, etc.) consistently across the project. Never mix approaches.
3. **Translation keys** — Use descriptive, namespaced keys: `feature.component.element` (e.g., `dashboard.header.title`, `settings.form.saveButton`).
4. **Pluralization** — Use the i18n library's plural rules (ICU MessageFormat or equivalent). Never use ternaries like `count === 1 ? 'item' : 'items'`.
5. **Interpolation** — Use the library's interpolation for dynamic values: `t('items.count', { count: 5 })`. Never concatenate translated strings with variables.

### Layout & Formatting

1. **RTL support** — Use logical CSS properties (`margin-inline-start`, `padding-inline-end`) instead of physical (`margin-left`, `padding-right`). Set `dir="rtl"` on the root element based on locale.
2. **Text expansion** — Design UI to accommodate text that is 30-50% longer than English (German, French, etc.). Avoid fixed-width containers for text.
3. **Date/time formatting** — Use `Intl.DateTimeFormat` or the i18n library's date formatter. Never hardcode date formats like `MM/DD/YYYY`.
4. **Number formatting** — Use `Intl.NumberFormat` for numbers, currencies, and percentages. Decimal separators and grouping vary by locale.
5. **Currency** — Always format with locale-aware currency formatting. Never assume `$` or any specific symbol.

### Implementation Rules

1. **Locale detection** — Detect from browser (`navigator.language`), user preferences, or URL. Provide a fallback locale (typically `en`).
2. **Lazy load translations** — Load only the active locale's translations. Don't bundle all locales into the main bundle.
3. **No text in images** — Use CSS/SVG text or overlays instead. Images with baked-in text cannot be translated.
4. **Form validation messages** — All validation error messages MUST be translatable. Use message keys, not inline English strings.
5. **Accessibility + i18n** — `aria-label` values MUST also be translated. Use `t('key')` for all aria attributes containing user-facing text.
