/**
 * Offline-First Local Storage Engine for Personal Work
 * Allows the app to run 100% independently on phones & laptops even when offline!
 */

const STORAGE_KEY = 'personal_work_offline_tasks';
const SYNC_QUEUE_KEY = 'personal_work_sync_queue';

/**
 * Get all tasks from local persistent storage
 */
export function getLocalTasks() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (err) {
    console.warn('Failed to read local tasks', err);
    return [];
  }
}

/**
 * Save entire tasks array to local storage
 */
export function saveLocalTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.warn('Failed to save local tasks', err);
  }
}

/**
 * Find task index by ID or index
 */
function findTaskIndex(tasks, identifier) {
  if (typeof identifier === 'number') {
    return identifier >= 0 && identifier < tasks.length ? identifier : -1;
  }
  if (!identifier) return -1;
  return tasks.findIndex((t) => String(t.id) === String(identifier));
}

/**
 * Add a task to local storage
 */
export function addLocalTask(taskData) {
  const tasks = getLocalTasks();
  const newTask = {
    id: taskData.id || `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    task: taskData.task || '',
    description: taskData.description || '',
    completed: false,
    priority: taskData.priority || 'Low',
    category: taskData.category || 'Work',
    due_date: taskData.due_date || '',
    alarm_time: taskData.alarm_time || '',
    alarm_date: taskData.alarm_date || '',
    created_at: taskData.created_at || new Date().toISOString(),
    sync_account: taskData.sync_account || 'public',
  };
  tasks.unshift(newTask);
  saveLocalTasks(tasks);
  enqueueOfflineChange({ type: 'ADD', task: newTask });
  return { message: 'Task added locally', task: newTask };
}

/**
 * Toggle task completion locally
 */
export function completeLocalTask(identifier) {
  const tasks = getLocalTasks();
  const idx = findTaskIndex(tasks, identifier);
  if (idx >= 0 && tasks[idx]) {
    tasks[idx].completed = !tasks[idx].completed;
    saveLocalTasks(tasks);
    enqueueOfflineChange({ type: 'COMPLETE', id: tasks[idx].id, completed: tasks[idx].completed });
    return { message: 'Task completion toggled locally', task: tasks[idx] };
  }
  // Return fallback if index 0 is valid
  if (tasks.length > 0) {
    tasks[0].completed = !tasks[0].completed;
    saveLocalTasks(tasks);
    return { message: 'Task completion toggled locally', task: tasks[0] };
  }
  throw new Error('Task not found locally');
}

/**
 * Edit a task locally
 */
export function editLocalTask(identifier, payload) {
  const tasks = getLocalTasks();
  const idx = findTaskIndex(tasks, identifier);
  if (idx >= 0 && tasks[idx]) {
    tasks[idx] = {
      ...tasks[idx],
      ...payload,
    };
    saveLocalTasks(tasks);
    enqueueOfflineChange({ type: 'EDIT', id: tasks[idx].id, payload });
    return { message: 'Task updated locally', task: tasks[idx] };
  }
  if (tasks.length > 0) {
    tasks[0] = { ...tasks[0], ...payload };
    saveLocalTasks(tasks);
    return { message: 'Task updated locally', task: tasks[0] };
  }
  throw new Error('Task not found locally');
}

/**
 * Delete a task locally
 */
export function deleteLocalTask(identifier) {
  const tasks = getLocalTasks();
  const idx = findTaskIndex(tasks, identifier);
  if (idx >= 0) {
    const deleted = tasks.splice(idx, 1)[0];
    saveLocalTasks(tasks);
    enqueueOfflineChange({ type: 'DELETE', id: deleted?.id || identifier });
    return { message: 'Task deleted locally' };
  }
  throw new Error('Task not found locally');
}

// ─── Offline Queue Management ────────────────────────────────────────────────

export function enqueueOfflineChange(change) {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY);
    const queue = raw ? JSON.parse(raw) : [];
    queue.push({ ...change, timestamp: Date.now() });
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch {}
}

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function clearOfflineQueue() {
  try {
    localStorage.removeItem(SYNC_QUEUE_KEY);
  } catch {}
}

