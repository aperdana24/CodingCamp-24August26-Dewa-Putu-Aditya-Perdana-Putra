# Implementation Plan: Todo Life Dashboard

## Overview

Build a zero-dependency, single-page productivity dashboard as three files (`index.html`, `css/style.css`, `js/app.js`). All JavaScript is organised as five IIFE modules inside a single outer IIFE (`TodoDashboard`). Data is persisted exclusively in `localStorage`. Implementation proceeds module-by-module, starting with the HTML/CSS shell and the shared `StorageManager`, then building each feature panel, and finally wiring everything together in the bootstrap function.

---

## Tasks

- [x] 1. Scaffold project files and HTML structure
  - Create `index.html` at the project root with valid HTML5 boilerplate
  - Add `<link rel="stylesheet" href="css/style.css">` in `<head>`
  - Add `<script src="js/app.js" defer></script>` before `</body>` — no inline scripts
  - Add the dismissible error banner markup: `<div id="error-banner" class="error-banner hidden" role="alert"><span id="error-banner-msg"></span><button id="error-banner-close" aria-label="Dismiss">×</button></div>`
  - Add the four `<section>` panel skeletons inside a `<main class="dashboard">` element, with IDs and heading elements matching the design: greeting panel (`#greeting-text`, `#greeting-time`, `#greeting-date`), focus timer (`#timer-display`, `#timer-start`, `#timer-stop`, `#timer-reset`, `#timer-message`), to-do list (`#todo-input`, `#todo-add-btn`, `#todo-list`, `#todo-empty`, `#todo-input-error`), quick links (`#ql-label-input`, `#ql-url-input`, `#ql-add-btn`, `#ql-panel`, `#ql-label-error`, `#ql-url-error`)
  - Create `css/style.css` with an empty file (styles added in task 2)
  - Create `js/app.js` with the outer `TodoDashboard` IIFE skeleton and the five inner IIFE stubs (`StorageManager`, `GreetingPanel`, `FocusTimer`, `TodoList`, `QuickLinks`) plus the `init` bootstrap function and `DOMContentLoaded` listener
  - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [x] 2. Implement CSS layout and component styles
  - [x] 2.1 Implement the grid layout and panel card styles
    - Write `.dashboard` CSS Grid rule: `grid-template-columns: 1fr 1fr`, `gap: 1.5rem`, `max-width: 960px`, `margin: 0 auto`, `padding: 1.5rem`
    - Write `@media (max-width: 639px)` breakpoint that collapses grid to `grid-template-columns: 1fr`
    - Style each `<section>` as a card with border, padding, and `border-radius`
    - _Requirements: 12.2, 13.1_

  - [x] 2.2 Implement greeting panel, focus timer, and error banner styles
    - Style `#greeting-text` (large heading), `#greeting-time` (extra-large monospace clock), `#greeting-date` (muted subtitle)
    - Style `#timer-display` as an oversized monospace countdown display
    - Style the three timer buttons with appropriate enabled/disabled visual states
    - Style `#timer-message` as hidden by default; visible with a completion indicator when shown
    - Style the `.error-banner` as a top-of-page dismissible alert strip; hidden by default via `.hidden` utility class
    - _Requirements: 1.1, 1.2, 2.3, 2.7_

  - [x] 2.3 Implement to-do list and quick links styles
    - Style the task add form row (input + button inline)
    - Style `#todo-list` items: checkbox, label text, edit/delete controls; add strikethrough + opacity style for completed tasks (`.task-complete` class)
    - Style `#todo-empty` as a centred muted empty-state message
    - Style `#todo-input-error` as a small inline validation message; hidden by default
    - Style the Quick Links add form (two-row label/URL inputs with inline error spans)
    - Style `.ql-btn` shortcut buttons with a delete icon; add `.ql-btn--disabled` visual indicator for malformed URLs
    - _Requirements: 3.1, 4.1, 5.1, 5.2, 6.1, 8.1, 8.6, 9.2_

- [x] 3. Implement StorageManager module
  - [x] 3.1 Implement StorageManager core: load and save operations
    - Inside the `StorageManager` IIFE, define `KEYS = { TASKS: "todo-life-dashboard:tasks", LINKS: "todo-life-dashboard:links" }`
    - Implement `loadTasks()`: wrap `localStorage.getItem` + `JSON.parse` in try/catch; return `[]` on absent key or parse error, reset the key to `"[]"` on corrupt data
    - Implement `saveTasks(tasks)`: `JSON.stringify` + `localStorage.setItem`; catch `QuotaExceededError` and all other exceptions, call `_handleWriteError`
    - Implement `loadLinks()` and `saveLinks(links)` with identical behaviour for the links key
    - Implement `_handleWriteError(err)`: set `#error-banner-msg` text, remove `.hidden` from `#error-banner`; bind the close button once on first call
    - _Requirements: 7.1, 7.2, 7.3, 10.1, 10.2, 10.3, 11.1, 11.3, 11.4_

  - [ ]* 3.2 Write property tests for StorageManager serialization (Property 8, Property 15)
    - **Property 8: Task collection serialization is a lossless round-trip**
    - **Validates: Requirements 3.3, 4.5, 7.1, 7.4**
    - **Property 15: Link collection serialization is a lossless round-trip**
    - **Validates: Requirements 8.5, 8.8, 10.3, 10.4**

- [x] 4. Implement GreetingPanel module
  - [x] 4.1 Implement GreetingPanel: rendering and clock interval
    - Implement `_getGreeting(hour)`: return "Good morning" for 5–11, "Good afternoon" for 12–17, "Good evening" for 18–21, "Good night" for 22–23 and 0–4
    - Implement `_formatTime(date)`: return zero-padded `HH:MM` string
    - Implement `_formatDate(date)`: return `"Weekday, DD Month YYYY"` using `toLocaleDateString` or manual lookup arrays; wrap in try/catch and fall back to `"--:--"` / empty strings if `Date` is unavailable
    - Implement `_render()`: write values to `#greeting-time`, `#greeting-date`, `#greeting-text`
    - Implement `init()`: call `_render()` once, then `setInterval(_render, 60000)`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ]* 4.2 Write property tests for GreetingPanel formatting (Property 1, Property 2, Property 3)
    - **Property 1: Greeting text is determined entirely by hour**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - **Property 2: Time formatting produces valid HH:MM strings**
    - **Validates: Requirements 1.1**
    - **Property 3: Date formatting produces the correct long-form string**
    - **Validates: Requirements 1.2**

- [x] 5. Implement FocusTimer module
  - [x] 5.1 Implement FocusTimer state machine and controls
    - Define `TOTAL_SECONDS = 1500` and `state = { remaining: 1500, running: false, phase: 'idle' }` (phases: `idle`, `running`, `paused`, `completed`)
    - Implement `_formatTimer(n)`: convert integer seconds to zero-padded `MM:SS` string
    - Implement `_getButtonStates(phase)`: return `{ start, stop, reset }` enabled booleans per the spec table
    - Implement `_render()`: write `_formatTimer(state.remaining)` to `#timer-display`; apply enabled/disabled attributes to the three buttons; show/hide `#timer-message`
    - Implement `start()`: guard if already running; set `state.running = true`, `state.phase = 'running'`; start `setInterval(_tick, 1000)`; call `_render()`
    - Implement `stop()`: clear interval; set `state.running = false`, `state.phase = 'paused'`; call `_render()`
    - Implement `reset()`: clear interval; restore `state` to initial values; call `_render()`
    - Implement `_tick()`: decrement `state.remaining`; if zero call `_complete()`; else call `_render()`
    - Implement `_complete()`: clear interval; set `state.phase = 'completed'`; call `_render()` (which will show `#timer-message`)
    - Implement `init()`: call `_render()` and bind click handlers on `#timer-start`, `#timer-stop`, `#timer-reset`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9_

  - [ ]* 5.2 Write property tests for FocusTimer formatting (Property 4, Property 5)
    - **Property 4: Timer display correctly represents any second count**
    - **Validates: Requirements 2.3**
    - **Property 5: Timer button states are fully determined by timer state**
    - **Validates: Requirements 2.7, 2.8**

- [x] 6. Checkpoint — Ensure StorageManager, GreetingPanel, and FocusTimer are wired into `init()` and display correctly when `index.html` is opened in a browser. Ask the user if any issues arise.

- [x] 7. Implement TodoList module
  - [x] 7.1 Implement TodoList: core data operations and ID generation
    - Implement `generateId(prefix)` utility inside the outer IIFE: `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2,6)}`
    - Implement `_validateLabel(label)`: return `{ valid: false, error: "..." }` if trimmed value is empty or length exceeds 500; otherwise `{ valid: true }`
    - Implement `addTask(label)`: validate, create `Task` object `{ id, label: label.trim(), completed: false, createdAt: Date.now() }`, push to `tasks`, call `StorageManager.saveTasks(tasks)`, call `_renderList()`, clear and focus `#todo-input`
    - Implement `toggleComplete(id)`: flip `completed` flag, call `saveTasks`; on write error revert flag and restore DOM via `_renderList()`
    - Implement `deleteTask(id)`: filter task out of array, call `saveTasks`, call `_renderList()`
    - _Requirements: 3.2, 3.3, 3.4, 5.2, 5.3, 5.4, 5.5, 6.2, 6.3_

  - [ ]* 7.2 Write property tests for TodoList add/delete/toggle (Property 6, Property 7, Property 11, Property 12)
    - **Property 6: Adding a valid task always increases the task list length by exactly one**
    - **Validates: Requirements 3.2**
    - **Property 7: Invalid task labels are always rejected**
    - **Validates: Requirements 3.4, 3.5**
    - **Property 11: Toggling completion twice restores the original state**
    - **Validates: Requirements 5.2, 5.3**
    - **Property 12: Deleting a task removes it from the collection and decrements length**
    - **Validates: Requirements 6.2, 6.3**

  - [x] 7.3 Implement TodoList: edit mode
    - Add `editingId = null` to module scope
    - Implement `startEdit(id)`: if `editingId !== null` call `cancelEdit(editingId)` first; set `editingId = id`; re-render that task row in edit mode (replace label `<span>` with `<input>` pre-filled with current label, swap Edit button for Save/Cancel)
    - Implement `confirmEdit(id, newLabel)`: validate trimmed newLabel is non-empty and ≤ 255 chars; update task label to `newLabel.trim()`; set `editingId = null`; call `saveTasks`; call `_renderList()`
    - Implement `cancelEdit(id)`: set `editingId = null`; call `_renderList()` to restore read-only view
    - Bind Escape key on the edit input to `cancelEdit`; bind Enter key to `confirmEdit`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 7.4 Write property tests for TodoList edit operations (Property 9, Property 10)
    - **Property 9: Confirmed edits store the trimmed label**
    - **Validates: Requirements 4.4**
    - **Property 10: Editing a second task always cancels the first**
    - **Validates: Requirements 4.8**

  - [x] 7.5 Implement TodoList: DOM rendering
    - Implement `_renderTask(task)`: build and return a `<li>` element containing a checkbox (checked state matches `task.completed`), a label `<span>` with `.task-complete` class when completed, Edit button, and Delete button; attach event handlers inline
    - Implement `_renderList()`: clear `#todo-list`; if `tasks.length === 0` show `#todo-empty` and hide the list; else hide `#todo-empty`, append one `_renderTask` element per task
    - Implement `_showInputError(msg)`: set text of `#todo-input-error`, remove `.hidden`; clear error on next successful submission
    - Implement `init(tasks)`: set module-level `tasks` array; call `_renderList()`; bind `#todo-add-btn` click and `#todo-input` keydown (Enter) to `addTask`
    - _Requirements: 3.1, 3.2, 3.4, 4.1, 4.2, 5.1, 6.1, 7.1, 7.2_

- [x] 8. Implement QuickLinks module
  - [x] 8.1 Implement QuickLinks: core data operations
    - Implement `_validateLink(label, url)`: return `{ valid: false, errors: [...] }` if label is empty/whitespace, if url is empty, or if url does not start with `http://` or `https://`; return `{ valid: true }` otherwise
    - Implement `addLink(label, url)`: validate; create `Link` object `{ id: generateId('link'), label: label.trim(), url: url.trim(), createdAt: Date.now() }`; push to `links`; call `StorageManager.saveLinks(links)`; call `_renderPanel()`; clear form inputs
    - Implement `deleteLink(id)`: filter link out of array; call `saveLinks`; call `_renderPanel()`
    - Implement `_openLink(url)`: call `window.open(url, '_blank')`; if return value is null show an error via `StorageManager._handleWriteError` with message "Link could not be opened."
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.7, 8.8, 9.1_

  - [ ]* 8.2 Write property tests for QuickLinks add/delete (Property 13, Property 14)
    - **Property 13: Adding a valid link always increases the link list length by exactly one**
    - **Validates: Requirements 8.2**
    - **Property 14: Invalid link fields are always rejected**
    - **Validates: Requirements 8.3, 8.4**

  - [x] 8.3 Implement QuickLinks: DOM rendering
    - Implement `_renderLinkButton(link)`: build and return a `<div>` containing a `<button>` (with `link.label` as text, click handler calls `_openLink(link.url)`; add `.ql-btn--disabled` + `disabled` attribute if url is malformed) and a delete `<button>` that calls `deleteLink(link.id)`
    - Implement `_renderPanel()`: clear `#ql-panel`; append one `_renderLinkButton` element per link
    - Implement `init(links)`: set module-level `links` array; call `_renderPanel()`; bind `#ql-add-btn` click to read `#ql-label-input` and `#ql-url-input`, call `addLink`, and show per-field errors in `#ql-label-error` / `#ql-url-error` on validation failure
    - _Requirements: 8.1, 8.6, 9.2, 10.1, 10.2_

- [x] 9. Checkpoint — Ensure all modules are wired into `init()` and fully functional when `index.html` is opened in a browser. Ask the user if any issues arise.

- [x] 10. Wire all modules in the bootstrap function and validate full integration
  - [x] 10.1 Complete the `init` bootstrap function
    - In the `init` function: call `GreetingPanel.init()`, `FocusTimer.init()`, `StorageManager.loadTasks()` → pass result to `TodoList.init()`, `StorageManager.loadLinks()` → pass result to `QuickLinks.init()`
    - Verify `document.addEventListener('DOMContentLoaded', init)` is the sole page-load entry point
    - Confirm no module touches `localStorage` directly — all storage calls route through `StorageManager`
    - _Requirements: 11.1, 11.2, 12.3_

  - [x] 10.2 Validate HTML semantics, accessibility, and structural constraints
    - Confirm `index.html` has no inline `<style>` or `<script>` blocks
    - Confirm `<link>` points to `css/style.css` and `<script defer>` points to `js/app.js` — no other CSS or JS references exist
    - Add `role="list"` to `#todo-list` and `aria-live="polite"` to `#timer-message` and `#error-banner`
    - Confirm all interactive controls have visible labels or `aria-label` attributes
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 13.3_

  - [ ]* 10.3 Write integration smoke tests for full data round-trips
    - Seed `localStorage` with a pre-built tasks array and links array before calling `init()`; assert all items render in the DOM
    - Call `addTask()` and assert the new task appears in the list and in `localStorage`
    - Call `deleteTask()` on an existing task and assert it is removed from the DOM and `localStorage`
    - Call `addLink()` and assert the shortcut button appears and the link is in `localStorage`
    - _Requirements: 7.1, 7.3, 10.1, 10.3_

- [x] 11. Final checkpoint — Open `index.html` in Chrome, Firefox, Edge, and Safari (or emulate). Verify all four panels render, all controls respond within 100 ms, data survives a page reload, and the layout collapses to single-column below 640 px. Ensure all tests pass. Ask the user if any questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests reference the numbered properties in `design.md`'s **Correctness Properties** section; use [fast-check](https://github.com/dubzzz/fast-check) with Vitest or a plain browser harness
- `generateId(prefix)` is a shared utility defined once in the outer `TodoDashboard` IIFE scope and called by both `TodoList` and `QuickLinks`
- StorageManager's `_handleWriteError` is also used by `QuickLinks._openLink` for the blocked-popup case — expose it from the module's public API
- All five modules must expose only the methods called by other modules or by `init`; all internal helpers remain private to the IIFE

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.1"] },
    { "id": 3, "tasks": ["3.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "5.1"] },
    { "id": 5, "tasks": ["5.2", "7.1"] },
    { "id": 6, "tasks": ["7.2", "7.3", "8.1"] },
    { "id": 7, "tasks": ["7.4", "7.5", "8.2", "8.3"] },
    { "id": 8, "tasks": ["10.1"] },
    { "id": 9, "tasks": ["10.2"] },
    { "id": 10, "tasks": ["10.3"] }
  ]
}
```
