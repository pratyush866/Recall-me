/**
 * Hybrid API Service: Seamless Flask Backend + Offline-First Local Storage
 * When laptop server is running: syncs with Python backend.
 * When laptop is OFF or away from Wi-Fi: automatically falls back to offline storage on phone!
 */

import {
  getLocalTasks,
  saveLocalTasks,
  addLocalTask,
  completeLocalTask,
  editLocalTask,
  deleteLocalTask,
} from './utils/offlineStorage';

const BASE_URL = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';
const API_BASE = `${BASE_URL}/tasks`;

// Track whether backend is currently reachable
let remoteServerAvailable = true;

export function isOffline() {
  return !remoteServerAvailable;
}

// Helper with timeout to prevent hanging on disconnected network
async function fetchWithTimeout(url, options = {}, timeoutMs = 2500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

export async function fetchTasks() {
  try {
    const response = await fetchWithTimeout(API_BASE);
    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }
    const remoteTasks = await response.json();
    remoteServerAvailable = true;
    // Cache remote tasks into local storage
    saveLocalTasks(remoteTasks);
    return remoteTasks;
  } catch (err) {
    console.log('Remote server unreachable, loading from local offline storage:', err.message);
    remoteServerAvailable = false;
    return getLocalTasks();
  }
}

export async function addTask(payload) {
  const bodyData = typeof payload === 'string' ? { task: payload } : payload;

  try {
    const response = await fetchWithTimeout(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to add task on server');
    }

    remoteServerAvailable = true;
    const result = await response.json();
    return result;
  } catch (err) {
    console.log('Using offline add task:', err.message);
    remoteServerAvailable = false;
    return addLocalTask(bodyData);
  }
}

export async function completeTask(index) {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${index}/complete`, {
      method: 'PUT',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to complete task on server');
    }

    remoteServerAvailable = true;
    return await response.json();
  } catch (err) {
    console.log('Using offline complete task:', err.message);
    remoteServerAvailable = false;
    return completeLocalTask(index);
  }
}

export async function editTask(index, payload) {
  const bodyData = typeof payload === 'string' ? { task: payload } : payload;

  try {
    const response = await fetchWithTimeout(`${API_BASE}/${index}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update task on server');
    }

    remoteServerAvailable = true;
    return await response.json();
  } catch (err) {
    console.log('Using offline edit task:', err.message);
    remoteServerAvailable = false;
    return editLocalTask(index, bodyData);
  }
}

export async function deleteTask(index) {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${index}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to delete task on server');
    }

    remoteServerAvailable = true;
    return await response.json();
  } catch (err) {
    console.log('Using offline delete task:', err.message);
    remoteServerAvailable = false;
    return deleteLocalTask(index);
  }
}
