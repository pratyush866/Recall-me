/**
 * Offline-First Local Storage Engine for Personal Work
 * Allows the app to run 100% independently on phones even when laptop/Flask server is off!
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
 * Add a task to local storage
 */
export function addLocalTask(taskData) {
  const tasks = getLocalTasks();
  const newTask = {
    task: taskData.task || '',
    description: taskData.description || '',
    completed: false,
    priority: taskData.priority || 'Low',
    category: taskData.category || 'Work',
    due_date: taskData.due_date || '',
    alarm_time: taskData.alarm_time || '',
    alarm_date: taskData.alarm_date || '',
    created_at: new Date().toISOString(),
  };
  tasks.unshift(newTask);
  saveLocalTasks(tasks);
  return { message: 'Task added locally', task: newTask };
}

/**
 * Toggle task completion locally
 */
export function completeLocalTask(index) {
  const tasks = getLocalTasks();
  if (tasks[index]) {
    tasks[index].completed = !tasks[index].completed;
    saveLocalTasks(tasks);
    return { message: 'Task completion toggled locally' };
  }
  throw new Error('Task not found locally');
}

/**
 * Edit a task locally
 */
export function editLocalTask(index, payload) {
  const tasks = getLocalTasks();
  if (tasks[index]) {
    tasks[index] = {
      ...tasks[index],
      ...payload,
    };
    saveLocalTasks(tasks);
    return { message: 'Task updated locally' };
  }
  throw new Error('Task not found locally');
}

/**
 * Delete a task locally
 */
export function deleteLocalTask(index) {
  const tasks = getLocalTasks();
  if (index >= 0 && index < tasks.length) {
    tasks.splice(index, 1);
    saveLocalTasks(tasks);
    return { message: 'Task deleted locally' };
  }
  throw new Error('Task not found locally');
}
