# Design Document: Todo Life Dashboard

## Overview

The Todo Life Dashboard is a fully client-side, single-page web application (SPA) that serves as a personal productivity hub. It delivers four features — a time-aware greeting, a 25-minute focus timer, a persistent to-do list, and a quick links panel — in a single HTML file with one CSS file and one JavaScript file. No build tooling, no backend, and no external dependencies are required.

The app stores all user data exclusively in the browser's `localStorage` API, making it deployable as:
- A static web page opened directly from the filesystem (`file://`)
- A hosted static web page
- A browser extension new-tab override page

**Key design principles:**
- **Zero-dependency**: No npm, no bundlers, no CDN imports. The three files ship as-is.
- **Module-first JS**: The single JS file is internally divided into well-scoped modules (IIFE or ES module patterns) to keep concerns separated without introducing build steps.
- **Resilient persistence**: Every mutation of user data writes to `localStorage` immediately and handles write failures gracefully with user-visible error messages.

---

## Architecture

### High-Level Structure

```
project-root/
├── index.html          ← Single HTML page; the entire Dashboard
├── css/
│   └── style.css       ← All styling (layout, themes, component styles)
└── js/
    └── app.js          ← All JavaScript (modules, event handlers, storage)
```

The HTML file is the entry point. It links the CSS file via `<link rel="stylesheet">` and the JS file via `<script src="js/app.js" defer>`. No inline `<style>` or `<script>` blocks exist in the HTML.

### Module Dependency Graph

```mermaid
graph TD
    HTML[index.html]
    CSS[css/style.css]
    JS[js/app.js]

    HTML -->|link| CSS
    HTML -->|script defer| JS

    subgraph JS[js/app.js]
        SM[StorageManager]
        GP[GreetingPanel]
        FT[FocusTimer]
        TL[TodoList]
        QL[QuickLinks]
        INIT[init / bootstrap]

        INIT --> SM
        INIT --> GP
        INIT --> FT
        INIT --> TL
        INIT --> QL

        GP -.->|reads system clock| GP
        FT -.->|setInterval| FT
        TL --> SM
        QL --> SM
    end
```

### Execution Flow at Page Load

```mermaid
sequenceDiagram
    participant Browser
    participant HTML as index.html
    participant JS as app.js (init)
    participant SM as StorageManager
    participant GP as GreetingPanel
    participant FT as FocusTimer
    participant TL as TodoList
    participant QL as QuickLinks

    Browser->>HTML: parse DOM
    HTML->>JS: DOMContentLoaded fires
    JS->>SM: verify localStorage availability
    JS->>GP: init() → render time/date/greeting
    JS->>FT: init() → render 25:00, bind controls
    JS->>SM: loadTasks()
    SM-->>TL: Task[]
    JS->>TL: init(tasks) → render list
    JS->>SM: loadLinks()
    SM-->>QL: Link[]
    JS->>QL: init(links) → render buttons
    GP->>GP: setInterval (60 s clock update)
```

---

## Components and Interfaces

### 1. StorageManager

Responsible for all `localStorage` reads and writes. Centralises storage key names and error handling so other modules never touch `localStorage` directly.

```
StorageManager
  ├── KEYS
  │   ├── TASKS  = "todo-life-dashboard:tasks"
  │   └── LINKS  = "todo-life-dashboard:links"
  ├── loadTasks()     → Task[]
  ├── saveTasks(tasks: Task[])  → void
  ├── loadLinks()     → Link[]
  ├── saveLinks(links: Link[])  → void
  └── _handleWriteError(err)    → void  (displays error banner)
```

**Interface contract:**
- `loadTasks()` returns a `Task[]` array. Returns `[]` if the key is absent or data is corrupt (and resets the key to `"[]"`).
- `saveTasks(tasks)` serialises the array to JSON and calls `localStorage.setItem`. Catches `QuotaExceededError` and other exceptions, calls `_handleWriteError`.
- `loadLinks()` / `saveLinks(links)` behave identically for the link collection.
- `_handleWriteError(err)` shows a dismissible error banner in the DOM.

### 2. GreetingPanel

Reads the system clock to display the current time, date, and contextual greeting. No external dependencies.

```
GreetingPanel
  ├── init()          → void   (initial render + starts interval)
  ├── _render()       → void   (updates DOM elements)
  ├── _getGreeting(hour: number)  → string
  └── _formatDate(date: Date)     → string
```

**DOM targets** (by `id`):
- `#greeting-time`   — HH:MM display
- `#greeting-date`   — "Weekday, DD Month YYYY"
- `#greeting-text`   — "Good morning / afternoon / evening / night"

**Greeting hour ranges:**
| Range | Message |
|---|---|
| 05:00 – 11:59 | Good morning |
| 12:00 – 17:59 | Good afternoon |
| 18:00 – 21:59 | Good evening |
| 22:00 – 04:59 | Good night |

`setInterval` fires every 60 000 ms to call `_render()` again.

### 3. FocusTimer

Manages countdown state and control button states via `setInterval`/`clearInterval`. Does not persist timer state to localStorage (timer resets on page reload by design).

```
FocusTimer
  ├── TOTAL_SECONDS = 1500  (25 min)
  ├── state: { remaining: number, running: boolean }
  ├── init()          → void
  ├── start()         → void
  ├── stop()          → void
  ├── reset()         → void
  ├── _tick()         → void   (decrements remaining, checks completion)
  ├── _render()       → void   (updates display and button states)
  └── _complete()     → void   (stops timer, shows completion message)
```

**DOM targets:**
- `#timer-display`    — "MM:SS"
- `#timer-start`      — Start button
- `#timer-stop`       — Stop button
- `#timer-reset`      — Reset button
- `#timer-message`    — Completion/status message area

**Button state machine:**

```mermaid
stateDiagram-v2
    [*] --> Idle : init / reset
    Idle --> Running : Start clicked
    Running --> Paused : Stop clicked
    Paused --> Running : Start clicked
    Running --> Idle : Reset clicked
    Paused --> Idle : Reset clicked
    Running --> Completed : countdown reaches 00:00
    Completed --> Idle : Reset clicked

    state Idle {
        Start: enabled
        Stop: disabled
        Reset: enabled
    }
    state Running {
        Start: disabled
        Stop: enabled
        Reset: enabled
    }
    state Paused {
        Start: enabled
        Stop: disabled
        Reset: enabled
    }
```

### 4. TodoList

Manages the in-memory task array and the DOM task list. All mutations go through `StorageManager`.

```
TodoList
  ├── tasks: Task[]
  ├── editingId: string | null
  ├── init(tasks: Task[])   → void
  ├── addTask(label: string)         → void
  ├── startEdit(id: string)          → void
  ├── confirmEdit(id, newLabel)      → void
  ├── cancelEdit(id: string)         → void
  ├── toggleComplete(id: string)     → void
  ├── deleteTask(id: string)         → void
  ├── _renderList()                  → void
  ├── _renderTask(task: Task)        → HTMLElement
  ├── _validateLabel(label: string)  → { valid: boolean, error?: string }
  └── _showInputError(msg: string)   → void
```

**DOM targets:**
- `#todo-input`       — Text input for new task
- `#todo-add-btn`     — Add button
- `#todo-list`        — `<ul>` container
- `#todo-empty`       — Empty-state message

**Edit exclusivity**: `editingId` tracks whether a task is in edit mode. Calling `startEdit` while another task is in edit mode first calls `cancelEdit` on the current `editingId`.

### 5. QuickLinks

Manages the link array and renders shortcut buttons. All mutations go through `StorageManager`.

```
QuickLinks
  ├── links: Link[]
  ├── init(links: Link[])             → void
  ├── addLink(label: string, url: string)  → void
  ├── deleteLink(id: string)               → void
  ├── _renderPanel()                       → void
  ├── _renderLinkButton(link: Link)        → HTMLElement
  ├── _validateLink(label, url)            → { valid: boolean, errors: string[] }
  └── _openLink(url: string)               → void
```

**DOM targets:**
- `#ql-label-input`   — Label field
- `#ql-url-input`     — URL field
- `#ql-add-btn`       — Add button
- `#ql-panel`         — Container for shortcut buttons
- `#ql-label-error`   — Inline error for label field
- `#ql-url-error`     — Inline error for URL field

**URL validation**: accepts only strings starting with `http://` or `https://`.

**Disabled state**: if a link's URL is missing or malformed at render time, the button is rendered with `disabled` attribute and a visual indicator class.

---

## Data Models

### Task Object

```json
{
  "id": "task_1721900000000_4f2a",
  "label": "Buy groceries",
  "completed": false,
  "createdAt": 1721900000000
}
```

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier. Format: `"task_{timestamp}_{random4hex}"` |
| `label` | `string` | Task text. 1–500 characters, trimmed. |
| `completed` | `boolean` | Completion state. |
| `createdAt` | `number` | Unix timestamp (ms) at creation. Determines display order. |

**localStorage key:** `todo-life-dashboard:tasks`
**Storage format:** JSON array of Task objects.

```json
[
  { "id": "task_1721900000000_4f2a", "label": "Buy groceries", "completed": false, "createdAt": 1721900000000 },
  { "id": "task_1721900005000_9c1b", "label": "Read for 30 min", "completed": true, "createdAt": 1721900005000 }
]
```

### Link Object

```json
{
  "id": "link_1721900010000_a3d7",
  "label": "GitHub",
  "url": "https://github.com",
  "createdAt": 1721900010000
}
```

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier. Format: `"link_{timestamp}_{random4hex}"` |
| `label` | `string` | Display label. 1–100 characters, trimmed. |
| `url` | `string` | Destination URL. Must start with `http://` or `https://`. 1–2000 chars. |
| `createdAt` | `number` | Unix timestamp (ms) at creation. Determines display order. |

**localStorage key:** `todo-life-dashboard:links`
**Storage format:** JSON array of Link objects.

### ID Generation

```js
function generateId(prefix) {
  const timestamp = Date.now();
  const rand = Math.random().toString(16).slice(2, 6);
  return `${prefix}_${timestamp}_${rand}`;
}
```

### localStorage Schema Summary

| Key | Value type | Default when absent |
|---|---|---|
| `todo-life-dashboard:tasks` | JSON string (`Task[]`) | `"[]"` |
| `todo-life-dashboard:links` | JSON string (`Link[]`) | `"[]"` |

---

## UI Layout

The dashboard uses CSS Grid for the top-level four-panel layout and Flexbox for internal component layouts.

### Grid Layout

```mermaid
graph LR
    subgraph Dashboard Grid [Dashboard — CSS Grid 2×2]
        GP[Greeting Panel\ntop-left]
        FT[Focus Timer\ntop-right]
        TL[To-Do List\nbottom-left]
        QL[Quick Links\nbottom-right]
    end
```

```css
.dashboard {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto auto;
  gap: 1.5rem;
  padding: 1.5rem;
  max-width: 960px;
  margin: 0 auto;
}
```

On smaller viewports (< 640 px) the grid collapses to a single column (`grid-template-columns: 1fr`).

### Panel Anatomy

Each panel is a `<section>` card with a heading and content area:

```
┌─────────────────────────────┐
│  Panel Heading              │
├─────────────────────────────┤
│                             │
│  Panel Content              │
│                             │
└─────────────────────────────┘
```

### Greeting Panel Layout

```
┌──────────────────────────────┐
│  Good morning                │  ← #greeting-text
│  09:42                       │  ← #greeting-time  (large)
│  Monday, 14 July 2025        │  ← #greeting-date
└──────────────────────────────┘
```

### Focus Timer Layout

```
┌──────────────────────────────┐
│  Focus Timer                 │
│                              │
│        25:00                 │  ← #timer-display  (XX-large)
│                              │
│   [Start]  [Stop]  [Reset]   │  ← #timer-start, #timer-stop, #timer-reset
│                              │
│   Focus session complete!    │  ← #timer-message  (hidden until complete)
└──────────────────────────────┘
```

### To-Do List Layout

```
┌──────────────────────────────┐
│  To-Do List                  │
│  [_______________] [Add]     │  ← #todo-input, #todo-add-btn
│  ✗ error message             │  ← #todo-input-error (hidden by default)
├──────────────────────────────┤
│  ☐ Buy groceries  [Edit][Del]│  ← task row: checkbox, label, controls
│  ☑ Read 30 min   [Edit][Del] │
│  ...                         │
│  (No tasks yet)              │  ← #todo-empty (shown when list is empty)
└──────────────────────────────┘
```

### Quick Links Layout

```
┌──────────────────────────────┐
│  Quick Links                 │
│  Label: [__________]  ✗ err │
│  URL:   [__________]  ✗ err │
│                    [Add Link]│
├──────────────────────────────┤
│  [GitHub ×]  [Docs ×]        │  ← shortcut buttons with delete icon
│  [YouTube ×] ...             │
└──────────────────────────────┘
```

---

## JavaScript Module Structure

The single `js/app.js` file uses an **IIFE-based module pattern** to avoid polluting the global scope without requiring a bundler or ES module loader (which has `file://` origin restrictions in some browsers).

```js
// js/app.js

const TodoDashboard = (() => {

  // ── StorageManager ──────────────────────────────────────────────
  const StorageManager = (() => { /* ... */ })();

  // ── GreetingPanel ───────────────────────────────────────────────
  const GreetingPanel = (() => { /* ... */ })();

  // ── FocusTimer ──────────────────────────────────────────────────
  const FocusTimer = (() => { /* ... */ })();

  // ── TodoList ────────────────────────────────────────────────────
  const TodoList = (() => { /* ... */ })();

  // ── QuickLinks ──────────────────────────────────────────────────
  const QuickLinks = (() => { /* ... */ })();

  // ── Bootstrap ───────────────────────────────────────────────────
  function init() {
    GreetingPanel.init();
    FocusTimer.init();
    const tasks = StorageManager.loadTasks();
    TodoList.init(tasks);
    const links = StorageManager.loadLinks();
    QuickLinks.init(links);
  }

  document.addEventListener('DOMContentLoaded', init);

})();
```

Each inner IIFE exposes only the methods that other modules need to call, keeping internal helpers private.

### Event Flow: Adding a Task

```mermaid
sequenceDiagram
    participant User
    participant DOM
    participant TL as TodoList
    participant SM as StorageManager
    participant LS as localStorage

    User->>DOM: clicks Add / presses Enter
    DOM->>TL: handleAddClick()
    TL->>TL: _validateLabel(input.value)
    alt invalid (empty / whitespace / too long)
        TL->>DOM: show error on #todo-input
    else valid
        TL->>TL: create Task object (generateId, label, completed=false)
        TL->>TL: tasks.push(newTask)
        TL->>SM: saveTasks(tasks)
        SM->>LS: localStorage.setItem(KEY, JSON.stringify(tasks))
        alt write succeeds
            SM-->>TL: (no error)
            TL->>DOM: _renderList() → append new task row
            TL->>DOM: clear #todo-input, focus it
        else write fails (QuotaExceeded etc.)
            SM->>DOM: show error banner
        end
    end
```

### Event Flow: Toggling Task Completion

```mermaid
sequenceDiagram
    participant User
    participant DOM
    participant TL as TodoList
    participant SM as StorageManager
    participant LS as localStorage

    User->>DOM: clicks checkbox on task row
    DOM->>TL: handleToggle(id)
    TL->>TL: find task by id, flip completed flag
    TL->>SM: saveTasks(tasks)
    SM->>LS: localStorage.setItem(...)
    alt write succeeds
        TL->>DOM: update row styling (strikethrough, opacity)
    else write fails
        SM->>DOM: show error banner
        TL->>TL: revert completed flag
        TL->>DOM: restore original row styling
    end
```

### Event Flow: Adding a Quick Link

```mermaid
sequenceDiagram
    participant User
    participant DOM
    participant QL as QuickLinks
    participant SM as StorageManager
    participant LS as localStorage

    User->>DOM: fills label + URL, clicks Add Link
    DOM->>QL: handleAddLink()
    QL->>QL: _validateLink(label, url)
    alt invalid
        QL->>DOM: show field-level error messages
    else valid
        QL->>QL: create Link object
        QL->>QL: links.push(newLink)
        QL->>SM: saveLinks(links)
        SM->>LS: localStorage.setItem(...)
        QL->>DOM: _renderPanel() → append button
        QL->>DOM: clear form inputs
    end
```

---

## Error Handling Strategy

### Error Categories and Responses

| Scenario | Detection | User-visible response | System behaviour |
|---|---|---|---|
| `localStorage` unavailable (SecurityError) | `try/catch` in `StorageManager.loadTasks/loadLinks` | Silent — render empty state | Operate in memory-only mode for session |
| `localStorage` write fails (QuotaExceededError) | `try/catch` in `saveTasks/saveLinks` | Dismissible error banner: "Changes could not be saved." | In-memory state remains updated; next write attempt will retry |
| Corrupt stored JSON (parse error) | `try/catch` around `JSON.parse` | None — transparent recovery | Discard corrupt data, reset key to `"[]"`, render empty state |
| Task deletion write fails | `try/catch` in `saveTasks` | Error banner: "Task could not be saved." | Task remains removed from visible list (per Req 6.4) |
| Toggle completion write fails | `try/catch` in `saveTasks` | Error banner | Revert in-memory toggle and DOM state (per Req 5.5) |
| System clock unavailable | `try/catch` around `Date` calls | Show "--:--" for time, omit date and greeting | Timer still usable; date/greeting fields blank |
| Tab open fails (`window.open` blocked) | Check return value of `window.open` | Error message: "Link could not be opened." | No navigation occurs |
| Invalid task label (empty / whitespace / >500 chars) | `_validateLabel` | Inline error on `#todo-input` | Submission rejected; focus retained on input |
| Invalid link fields | `_validateLink` | Inline field-level errors | Submission rejected |

### Error Banner Component

A single dismissible banner sits at the top of the page (outside the grid) and is shown/hidden by `StorageManager._handleWriteError`:

```html
<div id="error-banner" class="error-banner hidden" role="alert">
  <span id="error-banner-msg"></span>
  <button id="error-banner-close" aria-label="Dismiss">×</button>
</div>
```

The banner is hidden by default. On error: set message text, remove `hidden` class. Clicking ×  re-adds `hidden`.

---

## Testing Strategy

This feature is a client-side Vanilla JS application. The testing strategy focuses on **unit tests** (pure logic functions) and **integration/smoke tests** (DOM interactions, localStorage persistence). Property-based testing applies to several core logic modules.

### Unit Tests (Example-based)

- `StorageManager.loadTasks()` with absent key returns `[]`
- `StorageManager.loadTasks()` with corrupt JSON returns `[]` and resets key
- `GreetingPanel._getGreeting(hour)` returns correct string for each hour range boundary (4, 5, 11, 12, 17, 18, 21, 22)
- `GreetingPanel._formatDate(date)` formats correctly for known dates
- `FocusTimer._render()` sets correct disabled/enabled states for each timer state
- `TodoList._validateLabel('')` returns invalid; `_validateLabel('hello')` returns valid
- `QuickLinks._validateLink('', 'https://x.com')` returns invalid (missing label)
- `QuickLinks._validateLink('X', 'ftp://x.com')` returns invalid (bad protocol)

### Integration Tests (DOM + localStorage)

- Adding a task via `addTask()` appends a row to `#todo-list` and writes to `localStorage`
- Toggling a complete task removes strikethrough and updates `localStorage`
- Deleting a task removes the row and updates `localStorage`
- Loading with pre-seeded `localStorage` data renders all saved tasks and links on `init()`
- Adding a Quick Link appends a button and writes to `localStorage`

### Property-Based Tests

See the **Correctness Properties** section below for the universally quantified properties that property-based tests should implement. Each property test should run a minimum of 100 iterations.

**Recommended library:** [fast-check](https://github.com/dubzzz/fast-check) (JavaScript) — can be used in a browser test harness or with a lightweight test runner like Vitest.

**Tag format for each property test:**
```
// Feature: todo-life-dashboard, Property {N}: {property_text}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: Greeting text is determined entirely by hour

*For any* integer hour in [0, 23], `_getGreeting(hour)` must return exactly one of the four greeting strings according to the defined hour ranges, with no hour producing an unspecified or empty result.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Time formatting produces valid HH:MM strings

*For any* valid `Date` object, `_formatTime(date)` must return a string matching the pattern `^\d{2}:\d{2}$` where the hour component is in [00, 23] and the minute component is in [00, 59].

**Validates: Requirements 1.1**

---

### Property 3: Date formatting produces the correct long-form string

*For any* valid `Date` object, `_formatDate(date)` must return a string of the form `"Weekday, DD Month YYYY"` where the weekday name, day, month name, and year all correctly correspond to the given date.

**Validates: Requirements 1.2**

---

### Property 4: Timer display correctly represents any second count

*For any* integer `n` in [0, 1500], `_formatTimer(n)` must return a string matching `^\d{2}:\d{2}$` where the displayed total seconds equals `n` (i.e., `minutes × 60 + seconds === n`), and both components are zero-padded to two digits.

**Validates: Requirements 2.3**

---

### Property 5: Timer button states are fully determined by timer state

*For any* timer state value (idle, running, paused, completed), `_getButtonStates(state)` must return an object where Start, Stop, and Reset enabled/disabled values exactly match the specification: idle → {start: true, stop: false, reset: true}; running → {start: false, stop: true, reset: true}; paused → {start: true, stop: false, reset: true}; completed → {start: false, stop: false, reset: true}.

**Validates: Requirements 2.7, 2.8**

---

### Property 6: Adding a valid task always increases the task list length by exactly one

*For any* task list of arbitrary length and any valid label string (1–500 non-whitespace-only characters), calling `addTask(label)` must result in `tasks.length` increasing by exactly 1 and the final entry having a `label` equal to the trimmed input.

**Validates: Requirements 3.2**

---

### Property 7: Invalid task labels are always rejected

*For any* string composed entirely of whitespace characters (including the empty string), or any string whose length exceeds 500 characters, `_validateLabel(s)` must return `{ valid: false }` and `addTask(s)` must leave the task list unchanged.

**Validates: Requirements 3.4, 3.5**

---

### Property 8: Task collection serialization is a lossless round-trip

*For any* array of `Task` objects with valid field values, calling `saveTasks(tasks)` followed immediately by `loadTasks()` must return an array that is deeply equal to the original array (same length, same ids, labels, completed states, and creation order).

**Validates: Requirements 3.3, 4.5, 7.1, 7.4**

---

### Property 9: Confirmed edits store the trimmed label

*For any* task and any edit string that is non-empty after trimming and at most 255 characters, calling `confirmEdit(id, s)` must store `s.trim()` as the task's label — regardless of leading or trailing whitespace in the input string.

**Validates: Requirements 4.4**

---

### Property 10: Editing a second task always cancels the first

*For any* two distinct task IDs `id1` and `id2` in the task list, calling `startEdit(id1)` followed by `startEdit(id2)` must result in `editingId === id2` and the task with `id1` displaying its original label in read-only mode.

**Validates: Requirements 4.8**

---

### Property 11: Toggling completion twice restores the original state

*For any* task with any completion state, calling `toggleComplete(id)` twice in succession must return the task to its original `completed` value — i.e., double-toggle is the identity operation.

**Validates: Requirements 5.2, 5.3**

---

### Property 12: Deleting a task removes it from the collection and decrements length

*For any* task list containing at least one task, calling `deleteTask(id)` on a valid `id` must result in the collection no longer containing any task with that `id`, and `tasks.length` decreasing by exactly 1.

**Validates: Requirements 6.2, 6.3**

---

### Property 13: Adding a valid link always increases the link list length by exactly one

*For any* link list of arbitrary length and any valid `(label, url)` pair (label 1–100 chars, url starting with `http://` or `https://` and at most 2000 chars), calling `addLink(label, url)` must result in `links.length` increasing by exactly 1 and the final entry having matching label and url values.

**Validates: Requirements 8.2**

---

### Property 14: Invalid link fields are always rejected

*For any* `(label, url)` pair where either the label is empty, the url is empty, or the url does not begin with `http://` or `https://`, `_validateLink(label, url)` must return `{ valid: false }` and `addLink()` must leave the link list unchanged.

**Validates: Requirements 8.3, 8.4**

---

### Property 15: Link collection serialization is a lossless round-trip

*For any* array of `Link` objects with valid field values, calling `saveLinks(links)` followed immediately by `loadLinks()` must return an array that is deeply equal to the original array (same length, same ids, labels, urls, and creation order).

**Validates: Requirements 8.5, 8.8, 10.3, 10.4**

---
