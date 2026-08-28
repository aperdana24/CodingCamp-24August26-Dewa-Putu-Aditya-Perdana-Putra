// js/app.js
// Todo Life Dashboard — single-file application (IIFE module pattern)

const TodoDashboard = (() => {

  // ── Shared utility ─────────────────────────────────────────────
  /**
   * Generates a unique ID with the given prefix.
   * Format: "{prefix}_{timestamp}_{random4hex}"
   * @param {string} prefix
   * @returns {string}
   */
  function generateId(prefix) {
    const timestamp = Date.now();
    const rand = Math.random().toString(16).slice(2, 6);
    return `${prefix}_${timestamp}_${rand}`;
  }

  // ── StorageManager ─────────────────────────────────────────────
  const StorageManager = (() => {
    const KEYS = {
      TASKS: 'todo-life-dashboard:tasks',
      LINKS: 'todo-life-dashboard:links',
    };

    // Track whether the close-button listener has been bound
    let _closeButtonBound = false;

    function _load(key) {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return [];
        const parsed = JSON.parse(raw);
        // Ensure parsed value is actually an array
        if (!Array.isArray(parsed)) throw new SyntaxError('Not an array');
        return parsed;
      } catch (err) {
        // Corrupt or invalid data — reset the key to a clean empty array
        try {
          localStorage.setItem(key, '[]');
        } catch (_) {
          // If we can't even reset, silently continue
        }
        return [];
      }
    }

    function _save(key, data) {
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (err) {
        _handleWriteError(err);
      }
    }

    function loadTasks() {
      return _load(KEYS.TASKS);
    }

    function saveTasks(tasks) {
      _save(KEYS.TASKS, tasks);
    }

    function loadLinks() {
      return _load(KEYS.LINKS);
    }

    function saveLinks(links) {
      _save(KEYS.LINKS, links);
    }

    function _handleWriteError(err, msg) {
      const banner = document.getElementById('error-banner');
      const msgEl = document.getElementById('error-banner-msg');
      if (!banner || !msgEl) return;

      msgEl.textContent = msg || 'Changes could not be saved.';
      banner.classList.remove('hidden');

      // Bind the close button only once
      if (!_closeButtonBound) {
        const closeBtn = document.getElementById('error-banner-close');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => {
            banner.classList.add('hidden');
          });
          _closeButtonBound = true;
        }
      }
    }

    return {
      loadTasks,
      saveTasks,
      loadLinks,
      saveLinks,
      _handleWriteError,
    };
  })();

  // ── ThemeManager ───────────────────────────────────────────────
  const ThemeManager = (() => {
    const KEY = 'todo-life-dashboard:theme';

    function _applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      const btn = document.getElementById('theme-toggle');
      if (btn) {
        if (theme === 'dark') {
          btn.textContent = '☀️ Light';
          btn.setAttribute('aria-label', 'Switch to light mode');
        } else {
          btn.textContent = '🌙 Dark';
          btn.setAttribute('aria-label', 'Switch to dark mode');
        }
      }
    }

    function init() {
      const saved = localStorage.getItem(KEY) || 'light';
      _applyTheme(saved);

      const btn = document.getElementById('theme-toggle');
      if (btn) {
        btn.addEventListener('click', () => {
          const current = document.documentElement.getAttribute('data-theme') || 'light';
          const next = current === 'dark' ? 'light' : 'dark';
          _applyTheme(next);
          localStorage.setItem(KEY, next);
        });
      }
    }

    return { init };
  })();

  // ── GreetingPanel ──────────────────────────────────────────────
  const GreetingPanel = (() => {
    const NAME_KEY = 'todo-life-dashboard:name';

    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const MONTHS = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];

    /**
     * Returns the contextual greeting string for the given hour (0–23).
     * @param {number} hour
     * @returns {string}
     */
    function _getGreeting(hour) {
      if (hour >= 5 && hour <= 11) return 'Good morning';
      if (hour >= 12 && hour <= 17) return 'Good afternoon';
      if (hour >= 18 && hour <= 21) return 'Good evening';
      return 'Good night'; // 22–23 and 0–4
    }

    /**
     * Returns the current time as a zero-padded "HH:MM" string.
     * Falls back to "--:--" if the Date is invalid.
     * @param {Date} date
     * @returns {string}
     */
    function _formatTime(date) {
      try {
        const hh = String(date.getHours()).padStart(2, '0');
        const mm = String(date.getMinutes()).padStart(2, '0');
        return `${hh}:${mm}`;
      } catch (_) {
        return '--:--';
      }
    }

    /**
     * Returns the date formatted as "Weekday, DD Month YYYY".
     * Falls back to an empty string if the Date is invalid.
     * @param {Date} date
     * @returns {string}
     */
    function _formatDate(date) {
      try {
        const weekday = DAYS[date.getDay()];
        const day = date.getDate();
        const month = MONTHS[date.getMonth()];
        const year = date.getFullYear();
        return `${weekday}, ${day} ${month} ${year}`;
      } catch (_) {
        return '';
      }
    }

    /**
     * Reads the system clock and writes values to the greeting DOM elements.
     * Also updates the name display.
     */
    function _render() {
      try {
        const now = new Date();
        const timeEl     = document.getElementById('greeting-time');
        const dateEl     = document.getElementById('greeting-date');
        const textEl     = document.getElementById('greeting-text');
        const nameDisplay = document.getElementById('greeting-name-display');

        if (timeEl) timeEl.textContent = _formatTime(now);
        if (dateEl) dateEl.textContent = _formatDate(now);

        const name = localStorage.getItem(NAME_KEY) || '';
        if (textEl) {
          const base = _getGreeting(now.getHours());
          textEl.textContent = name ? `${base}, ${name}!` : base;
        }
        if (nameDisplay) {
          nameDisplay.textContent = name ? `Hi, ${name}` : '';
        }
      } catch (_) {
        // If the system clock or DOM is unavailable, degrade gracefully
        const timeEl = document.getElementById('greeting-time');
        const dateEl = document.getElementById('greeting-date');
        const textEl = document.getElementById('greeting-text');
        if (timeEl) timeEl.textContent = '--:--';
        if (dateEl) dateEl.textContent = '';
        if (textEl) textEl.textContent = '';
      }
    }

    /**
     * Performs the initial render and starts the 60-second clock interval.
     * Also binds the name edit/save/cancel controls.
     */
    function init() {
      _render();
      setInterval(_render, 60000);

      const nameRow      = document.getElementById('greeting-name-row');
      const nameEdit     = document.getElementById('greeting-name-edit');
      const nameInput    = document.getElementById('greeting-name-input');
      const editBtn      = document.getElementById('greeting-name-edit-btn');
      const saveBtn      = document.getElementById('greeting-name-save-btn');
      const cancelBtn    = document.getElementById('greeting-name-cancel-btn');

      if (editBtn) {
        editBtn.addEventListener('click', () => {
          if (nameRow)  nameRow.classList.add('hidden');
          if (nameEdit) nameEdit.classList.remove('hidden');
          if (nameInput) {
            nameInput.value = localStorage.getItem(NAME_KEY) || '';
            nameInput.focus();
          }
        });
      }

      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          const trimmed = nameInput ? nameInput.value.trim() : '';
          if (trimmed) {
            localStorage.setItem(NAME_KEY, trimmed);
          } else {
            localStorage.removeItem(NAME_KEY);
          }
          if (nameRow)  nameRow.classList.remove('hidden');
          if (nameEdit) nameEdit.classList.add('hidden');
          _render();
        });
      }

      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          if (nameRow)  nameRow.classList.remove('hidden');
          if (nameEdit) nameEdit.classList.add('hidden');
        });
      }

      if (nameInput) {
        nameInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (saveBtn) saveBtn.click();
          }
        });
      }
    }

    return { init, _getGreeting, _formatTime, _formatDate };
  })();

  // ── FocusTimer ─────────────────────────────────────────────────
  const FocusTimer = (() => {
    const TOTAL_SECONDS = 1500; // 25 minutes

    const state = {
      remaining: TOTAL_SECONDS,
      running: false,
      phase: 'idle', // idle | running | paused | completed
    };

    let _intervalId = null;

    /**
     * Converts a total second count into a zero-padded "MM:SS" string.
     * @param {number} n - Integer seconds in [0, 1500]
     * @returns {string}
     */
    function _formatTimer(n) {
      const minutes = Math.floor(n / 60);
      const seconds = n % 60;
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    /**
     * Returns the enabled/disabled state for each control button given the current phase.
     * @param {string} phase - 'idle' | 'running' | 'paused' | 'completed'
     * @returns {{ start: boolean, stop: boolean, reset: boolean }}
     */
    function _getButtonStates(phase) {
      switch (phase) {
        case 'running':
          return { start: false, stop: true, reset: true };
        case 'completed':
          return { start: false, stop: false, reset: true };
        case 'idle':
        case 'paused':
        default:
          return { start: true, stop: false, reset: true };
      }
    }

    /**
     * Writes current state to the DOM: timer display, button states, and completion message.
     */
    function _render() {
      const displayEl = document.getElementById('timer-display');
      const startBtn  = document.getElementById('timer-start');
      const stopBtn   = document.getElementById('timer-stop');
      const resetBtn  = document.getElementById('timer-reset');
      const msgEl     = document.getElementById('timer-message');

      if (displayEl) displayEl.textContent = _formatTimer(state.remaining);

      const btnStates = _getButtonStates(state.phase);
      if (startBtn) startBtn.disabled = !btnStates.start;
      if (stopBtn)  stopBtn.disabled  = !btnStates.stop;
      if (resetBtn) resetBtn.disabled = !btnStates.reset;

      if (msgEl) {
        if (state.phase === 'completed') {
          msgEl.textContent = 'Focus session complete!';
          msgEl.classList.remove('hidden');
        } else {
          msgEl.textContent = '';
          msgEl.classList.add('hidden');
        }
      }
    }

    /**
     * Starts the countdown. No-ops if already running.
     */
    function start() {
      if (state.phase === 'running') return;
      state.running = true;
      state.phase = 'running';
      _intervalId = setInterval(_tick, 1000);
      _render();
    }

    /**
     * Pauses the countdown, retaining remaining time.
     */
    function stop() {
      clearInterval(_intervalId);
      _intervalId = null;
      state.running = false;
      state.phase = 'paused';
      _render();
    }

    /**
     * Stops the countdown and restores the timer to its initial state.
     */
    function reset() {
      clearInterval(_intervalId);
      _intervalId = null;
      state.remaining = TOTAL_SECONDS;
      state.running = false;
      state.phase = 'idle';
      _render();
    }

    /**
     * Called every second while the timer is running.
     * Decrements remaining time and checks for completion.
     */
    function _tick() {
      state.remaining -= 1;
      if (state.remaining <= 0) {
        state.remaining = 0;
        _complete();
      } else {
        _render();
      }
    }

    /**
     * Handles timer reaching zero: clears the interval and transitions to 'completed' phase.
     */
    function _complete() {
      clearInterval(_intervalId);
      _intervalId = null;
      state.running = false;
      state.phase = 'completed';
      _render();
    }

    /**
     * Performs the initial render and binds click handlers to the three control buttons.
     */
    function init() {
      _render();

      const startBtn = document.getElementById('timer-start');
      const stopBtn  = document.getElementById('timer-stop');
      const resetBtn = document.getElementById('timer-reset');

      if (startBtn) startBtn.addEventListener('click', start);
      if (stopBtn)  stopBtn.addEventListener('click', stop);
      if (resetBtn) resetBtn.addEventListener('click', reset);
    }

    return { init, _formatTimer, _getButtonStates };
  })();

  // ── TodoList ───────────────────────────────────────────────────
  const TodoList = (() => {
    const SORT_KEY = 'todo-life-dashboard:sort';

    let tasks = [];
    let editingId = null;
    let sortOrder = 'date';

    /**
     * Returns a sorted copy of the tasks array based on the current sortOrder.
     * Does not mutate the original tasks array.
     * @returns {Object[]}
     */
    function _getSortedTasks() {
      const copy = tasks.slice();
      if (sortOrder === 'alpha') {
        copy.sort((a, b) => a.label.localeCompare(b.label));
      } else if (sortOrder === 'completed') {
        copy.sort((a, b) => {
          if (a.completed === b.completed) return a.createdAt - b.createdAt;
          return a.completed ? 1 : -1; // incomplete first
        });
      } else {
        // 'date' — original insertion order (by createdAt ascending)
        copy.sort((a, b) => a.createdAt - b.createdAt);
      }
      return copy;
    }

    /**
     * Validates a task label string.
     * @param {string} label
     * @returns {{ valid: boolean, error?: string }}
     */
    function _validateLabel(label) {
      const trimmed = (label || '').trim();
      if (trimmed.length === 0) {
        return { valid: false, error: 'Task label cannot be empty.' };
      }
      if (trimmed.length > 500) {
        return { valid: false, error: 'Task label cannot exceed 500 characters.' };
      }
      return { valid: true };
    }

    /**
     * Creates a new task and appends it to the list.
     * @param {string} label
     */
    function addTask(label) {
      const validation = _validateLabel(label);
      if (!validation.valid) {
        _showInputError(validation.error);
        return;
      }

      // Validation passed — clear any previous error immediately
      _clearInputError();

      const task = {
        id: generateId('task'),
        label: label.trim(),
        completed: false,
        createdAt: Date.now(),
      };

      tasks.push(task);
      StorageManager.saveTasks(tasks);
      _renderList();

      const input = document.getElementById('todo-input');
      if (input) {
        input.value = '';
        input.focus();
      }
    }

    /**
     * Flips the completed flag on a task.  Reverts on storage failure.
     * @param {string} id
     */
    function toggleComplete(id) {
      const task = tasks.find(t => t.id === id);
      if (!task) return;

      // Optimistically flip the flag
      const original = task.completed;
      task.completed = !task.completed;

      try {
        StorageManager.saveTasks(tasks);
        _renderList();
      } catch (_err) {
        // Revert in-memory state and restore DOM
        task.completed = original;
        _renderList();
      }
    }

    /**
     * Removes a task by id and persists the updated collection.
     * @param {string} id
     */
    function deleteTask(id) {
      tasks = tasks.filter(t => t.id !== id);
      StorageManager.saveTasks(tasks);
      _renderList();
    }

    function startEdit(id) {
      // If another task is already in edit mode, cancel it first (Req 4.8)
      if (editingId !== null && editingId !== id) {
        cancelEdit(editingId);
      }
      editingId = id;
      _renderList();
    }

    function confirmEdit(id, newLabel) {
      const trimmed = (newLabel || '').trim();

      // Reject empty / whitespace-only values (Req 4.5)
      if (trimmed.length === 0) {
        return;
      }

      // Reject labels exceeding 255 characters (design spec)
      if (trimmed.length > 255) {
        return;
      }

      const task = tasks.find(t => t.id === id);
      if (!task) return;

      task.label = trimmed;
      editingId = null;
      StorageManager.saveTasks(tasks);
      _renderList();
    }

    function cancelEdit(id) {
      editingId = null;
      _renderList();
    }

    function _clearInputError() {
      const errEl = document.getElementById('todo-input-error');
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.add('hidden');
      }
    }

    function _renderTask(task) {
      const li = document.createElement('li');

      // Checkbox
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', `Mark "${task.label}" as ${task.completed ? 'incomplete' : 'complete'}`);
      checkbox.addEventListener('change', () => toggleComplete(task.id));
      li.appendChild(checkbox);

      if (editingId === task.id) {
        // ── Edit mode ──────────────────────────────────────────────
        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'task-edit-input';
        editInput.value = task.label;
        editInput.setAttribute('aria-label', 'Edit task label');
        editInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            confirmEdit(task.id, editInput.value);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelEdit(task.id);
          }
        });
        li.appendChild(editInput);

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'task-btn task-btn--save';
        saveBtn.textContent = 'Save';
        saveBtn.addEventListener('click', () => confirmEdit(task.id, editInput.value));
        li.appendChild(saveBtn);

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'task-btn';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => cancelEdit(task.id));
        li.appendChild(cancelBtn);

        // Auto-focus the edit input after the element is in the DOM
        setTimeout(() => editInput.focus(), 0);
      } else {
        // ── Read mode ──────────────────────────────────────────────
        const labelSpan = document.createElement('span');
        labelSpan.className = 'task-label' + (task.completed ? ' task-complete' : '');
        labelSpan.textContent = task.label;
        li.appendChild(labelSpan);

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'task-btn';
        editBtn.textContent = 'Edit';
        editBtn.setAttribute('aria-label', `Edit task: ${task.label}`);
        editBtn.addEventListener('click', () => startEdit(task.id));
        li.appendChild(editBtn);

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'task-btn task-btn--delete';
        deleteBtn.textContent = 'Delete';
        deleteBtn.setAttribute('aria-label', `Delete task: ${task.label}`);
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
        li.appendChild(deleteBtn);
      }

      return li;
    }

    function _renderList() {
      const listEl  = document.getElementById('todo-list');
      const emptyEl = document.getElementById('todo-empty');
      if (!listEl) return;

      // Clear existing rows
      listEl.innerHTML = '';

      if (tasks.length === 0) {
        if (emptyEl) emptyEl.classList.remove('hidden');
        listEl.classList.add('hidden');
      } else {
        if (emptyEl) emptyEl.classList.add('hidden');
        listEl.classList.remove('hidden');
        _getSortedTasks().forEach(task => listEl.appendChild(_renderTask(task)));
      }
    }

    function _showInputError(msg) {
      const errEl = document.getElementById('todo-input-error');
      if (!errEl) return;
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
    }

    function init(initialTasks) {
      tasks = initialTasks;
      _renderList();

      // Restore saved sort preference
      const savedSort = localStorage.getItem(SORT_KEY);
      if (savedSort) {
        sortOrder = savedSort;
        const sel = document.getElementById('todo-sort-select');
        if (sel) sel.value = sortOrder;
        _renderList();
      }

      // Bind sort select
      const sortSel = document.getElementById('todo-sort-select');
      if (sortSel) {
        sortSel.addEventListener('change', () => {
          sortOrder = sortSel.value;
          localStorage.setItem(SORT_KEY, sortOrder);
          _renderList();
        });
      }

      const addBtn  = document.getElementById('todo-add-btn');
      const input   = document.getElementById('todo-input');

      if (addBtn) {
        addBtn.addEventListener('click', () => {
          _clearInputError();
          addTask(input ? input.value : '');
        });
      }

      if (input) {
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            _clearInputError();
            addTask(input.value);
          }
        });
      }
    }

    return { init, _validateLabel, startEdit, confirmEdit, cancelEdit };
  })();

  // ── QuickLinks ─────────────────────────────────────────────────
  const QuickLinks = (() => {
    let links = [];

    /**
     * Validates a link label and URL.
     * @param {string} label
     * @param {string} url
     * @returns {{ valid: boolean, errors: string[] }}
     */
    function _validateLink(label, url) {
      const errors = [];

      const trimmedLabel = (label || '').trim();
      if (trimmedLabel.length === 0) {
        errors.push('Label cannot be empty.');
      }

      const trimmedUrl = (url || '').trim();
      if (trimmedUrl.length === 0) {
        errors.push('URL cannot be empty.');
      } else if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
        errors.push('URL must start with http:// or https://.');
      }

      if (errors.length > 0) {
        return { valid: false, errors };
      }
      return { valid: true, errors: [] };
    }

    /**
     * Validates and adds a new link to the collection.
     * @param {string} label
     * @param {string} url
     */
    function addLink(label, url) {
      const validation = _validateLink(label, url);
      if (!validation.valid) {
        return;
      }

      const link = {
        id: generateId('link'),
        label: label.trim(),
        url: url.trim(),
        createdAt: Date.now(),
      };

      links.push(link);
      StorageManager.saveLinks(links);
      _renderPanel();

      const labelInput = document.getElementById('ql-label-input');
      const urlInput = document.getElementById('ql-url-input');
      if (labelInput) labelInput.value = '';
      if (urlInput) urlInput.value = '';
    }

    /**
     * Removes a link by id and persists the updated collection.
     * @param {string} id
     */
    function deleteLink(id) {
      links = links.filter(l => l.id !== id);
      StorageManager.saveLinks(links);
      _renderPanel();
    }

    /**
     * Opens a URL in a new tab. Shows an error banner if the tab was blocked.
     * @param {string} url
     */
    function _openLink(url) {
      const newTab = window.open(url, '_blank');
      if (newTab === null) {
        StorageManager._handleWriteError(new Error('Link could not be opened.'), 'Link could not be opened.');
      }
    }

    /**
     * Builds and returns a wrapped quick-link button element.
     * @param {Object} link - Link object { id, label, url, createdAt }
     * @returns {HTMLElement}
     */
    function _renderLinkButton(link) {
      const isValidUrl = link.url &&
        (link.url.startsWith('http://') || link.url.startsWith('https://'));

      const wrap = document.createElement('div');
      wrap.className = 'ql-btn-wrap';

      // Main link button
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ql-btn';
      btn.textContent = link.label;

      if (isValidUrl) {
        btn.addEventListener('click', () => _openLink(link.url));
      } else {
        btn.classList.add('ql-btn--disabled');
        btn.disabled = true;
      }

      // Delete button
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'ql-btn-delete';
      delBtn.setAttribute('aria-label', 'Delete link');
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => deleteLink(link.id));

      wrap.appendChild(btn);
      wrap.appendChild(delBtn);

      return wrap;
    }

    /**
     * Clears and re-renders the entire #ql-panel from the current links array.
     */
    function _renderPanel() {
      const panel = document.getElementById('ql-panel');
      if (!panel) return;

      // Clear existing content
      panel.innerHTML = '';

      links.forEach(link => {
        panel.appendChild(_renderLinkButton(link));
      });
    }

    /**
     * Sets the initial links collection, renders the panel, and binds the Add button.
     * @param {Object[]} initialLinks
     */
    function init(initialLinks) {
      links = initialLinks;
      _renderPanel();

      const addBtn     = document.getElementById('ql-add-btn');
      const labelInput = document.getElementById('ql-label-input');
      const urlInput   = document.getElementById('ql-url-input');
      const labelError = document.getElementById('ql-label-error');
      const urlError   = document.getElementById('ql-url-error');

      if (!addBtn) return;

      addBtn.addEventListener('click', () => {
        const label = labelInput ? labelInput.value : '';
        const url   = urlInput   ? urlInput.value   : '';

        const validation = _validateLink(label, url);

        // Clear previous errors
        if (labelError) { labelError.textContent = ''; labelError.classList.add('hidden'); }
        if (urlError)   { urlError.textContent   = ''; urlError.classList.add('hidden'); }

        if (!validation.valid) {
          // Map errors back to the correct field
          validation.errors.forEach(err => {
            if (err.toLowerCase().includes('label') && labelError) {
              labelError.textContent = err;
              labelError.classList.remove('hidden');
            } else if (urlError) {
              urlError.textContent = err;
              urlError.classList.remove('hidden');
            }
          });
          return;
        }

        addLink(label, url);
      });
    }

    return { init, _validateLink, deleteLink };
  })();

  // ── Bootstrap ──────────────────────────────────────────────────
  function init() {
    ThemeManager.init();
    GreetingPanel.init();
    FocusTimer.init();
    const tasks = StorageManager.loadTasks();
    TodoList.init(tasks);
    const links = StorageManager.loadLinks();
    QuickLinks.init(links);
  }

  document.addEventListener('DOMContentLoaded', init);

})();
