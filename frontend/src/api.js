/**
 * Hybrid Cloud + Local API Service
 * Priority 1: Supabase Cloud Database (for Vercel deployment & 24/7 cross-device mobile phone sync)
 * Priority 2: Local Python Flask Backend (for local laptop development)
 * Priority 3: Offline-First Local Storage (when offline or before configuring cloud keys)
 */

import {
  getLocalTasks,
  saveLocalTasks,
  addLocalTask,
  completeLocalTask,
  editLocalTask,
  deleteLocalTask,
} from './utils/offlineStorage';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

const BASE_URL = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';
const API_BASE = `${BASE_URL}/tasks`;

// Track active connection state: 'supabase' | 'server' | 'offline'
let currentConnectionMode = 'offline';

export function getConnectionMode() {
  if (isSupabaseConfigured() && currentConnectionMode === 'supabase') {
    return 'supabase';
  }
  return currentConnectionMode;
}

export function isOffline() {
  return currentConnectionMode === 'offline';
}

// Helper with short timeout to prevent hanging on disconnected network
async function fetchWithTimeout(url, options = {}, timeoutMs = 2000) {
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

/**
 * Fetch all tasks
 */
export async function fetchTasks() {
  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('tasks')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('Supabase fetch error, checking fallback:', error.message);
        } else if (data) {
          currentConnectionMode = 'supabase';
          saveLocalTasks(data); // Cache locally for instant offline loading
          return data;
        }
      } catch (err) {
        console.warn('Supabase request failed:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend (if running locally) ─────────────
  try {
    const response = await fetchWithTimeout(API_BASE);
    if (response.ok) {
      const remoteTasks = await response.json();
      currentConnectionMode = 'server';
      saveLocalTasks(remoteTasks);
      return remoteTasks;
    }
  } catch {
    // Flask not running or unreachable
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  return getLocalTasks();
}

/**
 * Add a new task
 */
export async function addTask(payload) {
  const bodyData = typeof payload === 'string' ? { task: payload } : payload;

  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const newTask = {
          task: bodyData.task || '',
          description: bodyData.description || '',
          due_date: bodyData.due_date || '',
          category: bodyData.category || 'Work',
          priority: bodyData.priority || 'Low',
          alarm_time: bodyData.alarm_time || '',
          alarm_date: bodyData.alarm_date || '',
          completed: false,
        };

        const { data, error } = await supabase
          .from('tasks')
          .insert([newTask])
          .select()
          .single();

        if (error) {
          console.warn('Supabase addTask error:', error.message);
        } else if (data) {
          currentConnectionMode = 'supabase';
          return { message: 'Task added to Supabase', task: data };
        }
      } catch (err) {
        console.warn('Supabase addTask failed:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyData),
    });

    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  return addLocalTask(bodyData);
}

/**
 * Toggle task completion status
 */
export async function completeTask(identifier, taskObj) {
  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const taskId = taskObj?.id || (typeof identifier !== 'object' && identifier ? identifier : null);

    if (supabase && taskId !== null) {
      try {
        const newStatus = taskObj ? !taskObj.completed : true;
        const { data, error } = await supabase
          .from('tasks')
          .update({ completed: newStatus })
          .eq('id', taskId)
          .select()
          .single();

        if (!error && data) {
          currentConnectionMode = 'supabase';
          return { message: 'Task status updated in Supabase', task: data };
        }
      } catch (err) {
        console.warn('Supabase completeTask failed:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${identifier}/complete`, {
      method: 'PUT',
    });
    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  const localIndex = typeof identifier === 'number' ? identifier : 0;
  return completeLocalTask(localIndex);
}

/**
 * Edit an existing task
 */
export async function editTask(identifier, payload, taskObj) {
  const bodyData = typeof payload === 'string' ? { task: payload } : payload;

  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const taskId = taskObj?.id || (typeof identifier !== 'object' && identifier ? identifier : null);

    if (supabase && taskId !== null) {
      try {
        const { data, error } = await supabase
          .from('tasks')
          .update({
            task: bodyData.task,
            description: bodyData.description,
            due_date: bodyData.due_date || '',
            category: bodyData.category,
            priority: bodyData.priority,
            alarm_time: bodyData.alarm_time || '',
            alarm_date: bodyData.alarm_date || '',
          })
          .eq('id', taskId)
          .select()
          .single();

        if (!error && data) {
          currentConnectionMode = 'supabase';
          return { message: 'Task updated in Supabase', task: data };
        }
      } catch (err) {
        console.warn('Supabase editTask failed:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${identifier}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyData),
    });
    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  const localIndex = typeof identifier === 'number' ? identifier : 0;
  return editLocalTask(localIndex, bodyData);
}

/**
 * Delete a task
 */
export async function deleteTask(identifier, taskObj) {
  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const taskId = taskObj?.id || (typeof identifier !== 'object' && identifier ? identifier : null);

    if (supabase && taskId !== null) {
      try {
        const { error } = await supabase
          .from('tasks')
          .delete()
          .eq('id', taskId);

        if (!error) {
          currentConnectionMode = 'supabase';
          return { message: 'Task deleted from Supabase' };
        }
      } catch (err) {
        console.warn('Supabase deleteTask failed:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${identifier}`, {
      method: 'DELETE',
    });
    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  const localIndex = typeof identifier === 'number' ? identifier : 0;
  return deleteLocalTask(localIndex);
}

/**
 * Subscribe to realtime task changes from Supabase (syncs mobile & laptop live)
 */
export function subscribeToRealtimeTasks(onChangeCallback) {
  if (!isSupabaseConfigured()) return () => {};

  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  try {
    const channel = supabase
      .channel('tasks-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          if (onChangeCallback) onChangeCallback(payload);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  } catch (err) {
    console.warn('Realtime subscription error:', err);
    return () => {};
  }
}
