# Requirements Document

## Introduction

The Todo Life Dashboard is a single-page, client-side web application that serves as a personal productivity hub. It combines a time-aware greeting, a focus timer, a persistent to-do list, and a customizable quick links panel — all built with HTML, CSS, and Vanilla JavaScript, with data persisted exclusively in the browser's Local Storage. The app requires no backend, no build tooling, and no external dependencies, making it deployable as a standalone web page or browser extension.

## Glossary

- **Dashboard**: The single HTML page that hosts all four feature panels.
- **Greeting_Panel**: The UI section that displays the current time, date, and a contextual greeting message.
- **Focus_Timer**: The UI section containing a 25-minute countdown timer with Start, Stop, and Reset controls.
- **Todo_List**: The UI section that allows the user to create, edit, complete, and delete task items.
- **Task**: A single item in the Todo_List, consisting of a text label and a completion state.
- **Quick_Links**: The UI section containing user-defined shortcut buttons that open external URLs.
- **Link**: A single entry in Quick_Links, consisting of a display label and a URL.
- **Local_Storage**: The browser's `localStorage` API used for all client-side data persistence.
- **Storage_Manager**: The JavaScript module responsible for reading from and writing to Local_Storage.
- **Timer_Worker**: The JavaScript logic responsible for tracking countdown state.

---

## Requirements

### Requirement 1: Time and Date Greeting

**User Story:** As a user, I want to see the current time, date, and a greeting appropriate to the time of day, so that the Dashboard feels personally relevant each time I open it.

#### Acceptance Criteria

1. THE Greeting_Panel SHALL display the current local time in HH:MM format, updated every 60 seconds.
2. THE Greeting_Panel SHALL display the current local date in a human-readable format (e.g., Monday, 14 July 2025).
3. WHEN the local hour is between 05:00 and 11:59, THE Greeting_Panel SHALL display the greeting "Good morning".
4. WHEN the local hour is between 12:00 and 17:59, THE Greeting_Panel SHALL display the greeting "Good afternoon".
5. WHEN the local hour is between 18:00 and 21:59, THE Greeting_Panel SHALL display the greeting "Good evening".
6. WHEN the local hour is between 22:00 and 04:59, THE Greeting_Panel SHALL display the greeting "Good night".

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute focus timer with Start, Stop, and Reset controls, so that I can time focused work sessions without leaving the Dashboard.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise with a countdown value of 25 minutes (1500 seconds) when the Dashboard loads.
2. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down one second per real second.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second.
4. WHEN the user activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the remaining time.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop the countdown and restore the displayed time to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display a visual indicator to notify the user that the session has ended.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL display the remaining time in MM:SS format.
8. WHILE the Focus_Timer is paused or reset, THE Start control SHALL be enabled and the Stop control SHALL be disabled.
9. WHILE the Focus_Timer is counting down, THE Stop control SHALL be enabled and the Start control SHALL be disabled.

---

### Requirement 3: To-Do List — Task Creation

**User Story:** As a user, I want to add new tasks to my to-do list, so that I can track what I need to accomplish.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a text input field and an Add button for creating new tasks.
2. WHEN the user submits a non-empty task label via the Add button or the Enter key, THE Todo_List SHALL append a new Task with that label and an incomplete state to the task list.
3. WHEN a new Task is added, THE Storage_Manager SHALL persist the updated task collection to Local_Storage.
4. IF the user submits an empty or whitespace-only task label, THEN THE Todo_List SHALL reject the submission and retain focus on the input field.

---

### Requirement 4: To-Do List — Task Editing

**User Story:** As a user, I want to edit an existing task's label, so that I can correct or update what I previously entered.

#### Acceptance Criteria

1. THE Todo_List SHALL provide an Edit control for each Task.
2. WHEN the user activates a Task's Edit control, THE Todo_List SHALL replace the Task's label display with an editable text field pre-filled with the current label.
3. WHEN the user confirms the edit via the Enter key or a Save control, THE Todo_List SHALL update the Task's label to the new non-empty value.
4. WHEN the user confirms the edit, THE Storage_Manager SHALL persist the updated task collection to Local_Storage.
5. IF the user confirms an edit with an empty or whitespace-only value, THEN THE Todo_List SHALL reject the change and retain the original label.
6. WHEN the user cancels the edit via the Escape key or a Cancel control, THE Todo_List SHALL discard the change and restore the original label display.

---

### Requirement 5: To-Do List — Task Completion

**User Story:** As a user, I want to mark tasks as done or undone, so that I can track my progress.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a checkbox or toggle control for each Task to represent its completion state.
2. WHEN the user activates the completion control on an incomplete Task, THE Todo_List SHALL set the Task's state to complete and apply a visual distinction (e.g., strikethrough text) to the Task.
3. WHEN the user activates the completion control on a complete Task, THE Todo_List SHALL set the Task's state to incomplete and remove the visual distinction.
4. WHEN a Task's completion state changes, THE Storage_Manager SHALL persist the updated task collection to Local_Storage.

---

### Requirement 6: To-Do List — Task Deletion

**User Story:** As a user, I want to delete tasks I no longer need, so that my list stays relevant.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a Delete control for each Task.
2. WHEN the user activates a Task's Delete control, THE Todo_List SHALL remove that Task from the list.
3. WHEN a Task is deleted, THE Storage_Manager SHALL persist the updated task collection to Local_Storage.

---

### Requirement 7: To-Do List — Task Persistence

**User Story:** As a user, I want my tasks to be saved between browser sessions, so that I do not lose my list when I close and reopen the Dashboard.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Storage_Manager SHALL read the task collection from Local_Storage and THE Todo_List SHALL render all persisted Tasks in their saved state.
2. IF no task data exists in Local_Storage when the Dashboard loads, THEN THE Todo_List SHALL render an empty task list.
3. THE Storage_Manager SHALL serialise the task collection as a JSON array before writing to Local_Storage.

---

### Requirement 8: Quick Links — Link Management

**User Story:** As a user, I want to add and remove shortcut buttons for my favourite websites, so that I can navigate to them quickly from the Dashboard.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide a form with a label field and a URL field, and an Add button for creating new Links.
2. WHEN the user submits a valid label and a valid URL, THE Quick_Links SHALL append a new shortcut button labelled with the provided label.
3. IF the user submits an empty label or an empty URL, THEN THE Quick_Links SHALL reject the submission and indicate which field is missing.
4. IF the user submits a URL that does not begin with `http://` or `https://`, THEN THE Quick_Links SHALL reject the submission and display a validation message.
5. WHEN a new Link is added, THE Storage_Manager SHALL persist the updated link collection to Local_Storage.
6. THE Quick_Links SHALL provide a Delete control for each Link.
7. WHEN the user activates a Link's Delete control, THE Quick_Links SHALL remove that Link from the panel.
8. WHEN a Link is deleted, THE Storage_Manager SHALL persist the updated link collection to Local_Storage.

---

### Requirement 9: Quick Links — Navigation

**User Story:** As a user, I want to click a quick link button to open the target website, so that I can reach my favourite sites without typing.

#### Acceptance Criteria

1. WHEN the user activates a Link's shortcut button, THE Dashboard SHALL open the Link's URL in a new browser tab.
2. THE Quick_Links SHALL render each Link's shortcut button with its saved label as the visible text.

---

### Requirement 10: Quick Links — Persistence

**User Story:** As a user, I want my quick links to be saved between browser sessions, so that I do not have to re-enter them each time.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Storage_Manager SHALL read the link collection from Local_Storage and THE Quick_Links SHALL render all persisted Links.
2. IF no link data exists in Local_Storage when the Dashboard loads, THEN THE Quick_Links SHALL render an empty link panel.
3. THE Storage_Manager SHALL serialise the link collection as a JSON array before writing to Local_Storage.

---

### Requirement 11: Data Storage Architecture

**User Story:** As a developer, I want all data stored exclusively in the browser's Local Storage, so that the app works without any backend or network dependency.

#### Acceptance Criteria

1. THE Storage_Manager SHALL use only the browser `localStorage` API for data persistence; no server requests SHALL be made.
2. THE Dashboard SHALL remain fully functional when the device has no network connection.
3. THE Storage_Manager SHALL store task data under a dedicated, namespaced key (e.g., `todo-life-dashboard:tasks`).
4. THE Storage_Manager SHALL store link data under a dedicated, namespaced key (e.g., `todo-life-dashboard:links`).

---

### Requirement 12: File and Code Structure

**User Story:** As a developer, I want the project to follow a simple, predictable file layout, so that the code is easy to navigate and maintain.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented as a single HTML file at the project root (e.g., `index.html`).
2. THE Dashboard SHALL reference exactly one CSS file located in a `css/` directory.
3. THE Dashboard SHALL reference exactly one JavaScript file located in a `js/` directory.
4. THE Dashboard SHALL not reference any external JavaScript frameworks or CSS frameworks.

---

### Requirement 13: Browser Compatibility and Performance

**User Story:** As a user, I want the Dashboard to load quickly and respond without lag in any modern browser, so that it does not interrupt my workflow.

#### Acceptance Criteria

1. THE Dashboard SHALL load and render all panels within 2 seconds on a modern desktop device with a cold browser cache.
2. WHEN the user interacts with any control (add, edit, delete, start timer, etc.), THE Dashboard SHALL reflect the change in the UI within 100 milliseconds.
3. THE Dashboard SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari without requiring browser extensions or polyfills beyond the application's own JavaScript file.
