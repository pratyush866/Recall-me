/**
 * Hybrid Cloud + Local API Service with Unified Multi-Device Sync & 100% Offline Support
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
  getOfflineQueue,
  clearOfflineQueue,
} from './utils/offlineStorage';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { getCurrentUser } from './utils/authService';

const BASE_URL = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';
const API_BASE = `${BASE_URL}/tasks`;

// Track active connection state: 'supabase' | 'server' | 'offline'
let currentConnectionMode = 'offline';

export function isBrowserOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function getConnectionMode() {
  if (isBrowserOffline()) return 'offline';
  if (isSupabaseConfigured() && currentConnectionMode === 'supabase') {
    return 'supabase';
  }
  return currentConnectionMode;
}

export function isOffline() {
  return isBrowserOffline() || currentConnectionMode === 'offline';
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

// Execute promise with timeout race (works safely with native Promises and Supabase Thenables)
function executeWithTimeout(promiseLike, ms = 2500) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Operation timed out')), ms);
  });
  const wrappedPromise = Promise.resolve(promiseLike).finally(() => {
    if (timer) clearTimeout(timer);
  });
  return Promise.race([wrappedPromise, timeoutPromise]);
}

/**
 * Encode sync account and alarm acknowledgement into description metadata
 */
export function encodeDescription(userDesc = '', syncAccount = '', acknowledgedAt = null) {
  const cleanDesc = (userDesc || '').replace(/<!--sync:[^>]+-->/g, '').trim();
  const metaObj = {};
  if (syncAccount && syncAccount !== 'public') metaObj.u = syncAccount;
  if (acknowledgedAt) metaObj.ack = acknowledgedAt;

  if (Object.keys(metaObj).length === 0) return cleanDesc;
  const metaTag = `\n<!--sync:${JSON.stringify(metaObj)}-->`;
  return cleanDesc ? `${cleanDesc}${metaTag}` : metaTag;
}

/**
 * Decode task description and extract metadata
 */
export function decodeTask(rawTask) {
  if (!rawTask) return rawTask;
  let cleanDesc = rawTask.description || '';
  let syncAccount = 'public';
  let acknowledgedAt = null;

  const match = cleanDesc.match(/<!--sync:(\{.*?\})-->/);
  if (match) {
    try {
      const meta = JSON.parse(match[1]);
      syncAccount = meta.u || 'public';
      acknowledgedAt = meta.ack || null;
    } catch {}
    cleanDesc = cleanDesc.replace(/<!--sync:[^>]+-->/g, '').trim();
  }

  return {
    ...rawTask,
    description: cleanDesc,
    sync_account: syncAccount,
    acknowledged_at: acknowledgedAt,
  };
}

/**
 * Fetch all tasks (filtered by user's unified account if logged in)
 */
export async function fetchTasks() {
  const user = getCurrentUser();
  const currentSyncId = user ? (user.id || user.email || user.syncCode) : null;

  // Immediate 0ms local return when offline
  if (isBrowserOffline()) {
    currentConnectionMode = 'offline';
    const localList = getLocalTasks();
    return (localList || []).map(decodeTask);
  }

  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const queryPromise = supabase
          .from('tasks')
          .select('*')
          .order('created_at', { ascending: false });

        const { data, error } = await executeWithTimeout(queryPromise, 2200);

        if (error) {
          console.warn('Supabase fetch error, checking fallback:', error.message);
        } else if (data) {
          currentConnectionMode = 'supabase';
          const decoded = data.map(decodeTask);

          // Filter by active unified account if logged in
          let visibleTasks = decoded;
          if (currentSyncId) {
            visibleTasks = decoded.filter((t) => {
              if (t.sync_account === currentSyncId) return true;
              if (t.sync_account === 'public' || !t.sync_account) return true;
              return false;
            });
          }

          saveLocalTasks(visibleTasks); // Cache locally for instant offline loading
          return visibleTasks;
        }
      } catch (err) {
        console.warn('Supabase request failed or timed out:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend (if running locally) ─────────────
  try {
    const response = await fetchWithTimeout(API_BASE, {}, 1800);
    if (response.ok) {
      const remoteTasks = await response.json();
      currentConnectionMode = 'server';
      const decoded = remoteTasks.map(decodeTask);
      saveLocalTasks(decoded);
      return decoded;
    }
  } catch {
    // Flask not running or unreachable
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  const localList = getLocalTasks();
  return (localList || []).map(decodeTask);
}

/**
 * Add a new task (automatically tags with current user's unified account)
 */
export async function addTask(payload) {
  const bodyData = typeof payload === 'string' ? { task: payload } : payload;
  const user = getCurrentUser();
  const syncAccount = user ? (user.id || user.email || user.syncCode) : 'public';
  const encodedDesc = encodeDescription(bodyData.description || '', syncAccount, null);

  // If offline, save locally immediately!
  if (isBrowserOffline()) {
    currentConnectionMode = 'offline';
    return addLocalTask({ ...bodyData, description: encodedDesc, sync_account: syncAccount });
  }

  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const newTask = {
          task: bodyData.task || '',
          description: encodedDesc,
          due_date: bodyData.due_date || '',
          category: bodyData.category || 'Work',
          priority: bodyData.priority || 'Low',
          alarm_time: bodyData.alarm_time || '',
          alarm_date: bodyData.alarm_date || '',
          completed: false,
        };

        const insertPromise = supabase
          .from('tasks')
          .insert([newTask])
          .select()
          .single();

        const { data, error } = await executeWithTimeout(insertPromise, 2500);

        if (error) {
          console.warn('Supabase addTask error:', error.message);
        } else if (data) {
          currentConnectionMode = 'supabase';
          const decoded = decodeTask(data);
          // Mirror to local cache
          const localTasks = getLocalTasks();
          localTasks.unshift(decoded);
          saveLocalTasks(localTasks);
          return { message: 'Task added to Supabase', task: decoded };
        }
      } catch (err) {
        console.warn('Supabase addTask failed or timed out:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...bodyData, description: encodedDesc }),
    }, 1800);

    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  return addLocalTask({ ...bodyData, description: encodedDesc, sync_account: syncAccount });
}

/**
 * Toggle task completion status
 */
export async function completeTask(identifier, taskObj) {
  // If offline, update locally immediately
  if (isBrowserOffline()) {
    currentConnectionMode = 'offline';
    return completeLocalTask(taskObj?.id || identifier);
  }

  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const taskId = taskObj?.id || (typeof identifier !== 'object' && identifier ? identifier : null);

    if (supabase && taskId !== null && !String(taskId).startsWith('local_')) {
      try {
        const newStatus = taskObj ? !taskObj.completed : true;
        const updatePromise = supabase
          .from('tasks')
          .update({ completed: newStatus })
          .eq('id', taskId)
          .select()
          .single();

        const { data, error } = await executeWithTimeout(updatePromise, 2200);

        if (!error && data) {
          currentConnectionMode = 'supabase';
          const decoded = decodeTask(data);
          // Update local cache
          const localTasks = getLocalTasks();
          const idx = localTasks.findIndex((t) => t.id === taskId);
          if (idx >= 0) {
            localTasks[idx] = decoded;
            saveLocalTasks(localTasks);
          }
          return { message: 'Task status updated in Supabase', task: decoded };
        }
      } catch (err) {
        console.warn('Supabase completeTask failed or timed out:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${identifier}/complete`, {
      method: 'PUT',
    }, 1800);
    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  return completeLocalTask(taskObj?.id || identifier);
}

/**
 * Edit an existing task
 */
export async function editTask(identifier, payload, taskObj) {
  const bodyData = typeof payload === 'string' ? { task: payload } : payload;
  const user = getCurrentUser();
  const syncAccount = taskObj?.sync_account || (user ? (user.id || user.email || user.syncCode) : 'public');
  const ack = bodyData.acknowledged_at !== undefined ? bodyData.acknowledged_at : taskObj?.acknowledged_at;
  const encodedDesc = encodeDescription(bodyData.description || '', syncAccount, ack);

  // If offline, edit locally immediately
  if (isBrowserOffline()) {
    currentConnectionMode = 'offline';
    return editLocalTask(taskObj?.id || identifier, { ...bodyData, description: encodedDesc });
  }

  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const taskId = taskObj?.id || (typeof identifier !== 'object' && identifier ? identifier : null);

    if (supabase && taskId !== null && !String(taskId).startsWith('local_')) {
      try {
        const updatePromise = supabase
          .from('tasks')
          .update({
            task: bodyData.task,
            description: encodedDesc,
            due_date: bodyData.due_date || '',
            category: bodyData.category,
            priority: bodyData.priority,
            alarm_time: bodyData.alarm_time || '',
            alarm_date: bodyData.alarm_date || '',
          })
          .eq('id', taskId)
          .select()
          .single();

        const { data, error } = await executeWithTimeout(updatePromise, 2200);

        if (!error && data) {
          currentConnectionMode = 'supabase';
          const decoded = decodeTask(data);
          const localTasks = getLocalTasks();
          const idx = localTasks.findIndex((t) => t.id === taskId);
          if (idx >= 0) {
            localTasks[idx] = decoded;
            saveLocalTasks(localTasks);
          }
          return { message: 'Task updated in Supabase', task: decoded };
        }
      } catch (err) {
        console.warn('Supabase editTask failed or timed out:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${identifier}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...bodyData, description: encodedDesc }),
    }, 1800);
    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  return editLocalTask(taskObj?.id || identifier, { ...bodyData, description: encodedDesc });
}

/**
 * Acknowledge an alarm on one device (syncs across all other connected devices)
 */
export async function acknowledgeAlarm(identifier, taskObj) {
  if (!taskObj) return;
  const nowIso = new Date().toISOString();
  return editTask(identifier, { ...taskObj, acknowledged_at: nowIso }, taskObj);
}

/**
 * Delete a task
 */
export async function deleteTask(identifier, taskObj) {
  // If offline, delete locally immediately
  if (isBrowserOffline()) {
    currentConnectionMode = 'offline';
    return deleteLocalTask(taskObj?.id || identifier);
  }

  // ── 1. Try Supabase Cloud Database ──────────────────────────────
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const taskId = taskObj?.id || (typeof identifier !== 'object' && identifier ? identifier : null);

    if (supabase && taskId !== null && !String(taskId).startsWith('local_')) {
      try {
        const deletePromise = supabase
          .from('tasks')
          .delete()
          .eq('id', taskId);

        const { error } = await executeWithTimeout(deletePromise, 2200);

        if (!error) {
          currentConnectionMode = 'supabase';
          const localTasks = getLocalTasks();
          const filtered = localTasks.filter((t) => t.id !== taskId);
          saveLocalTasks(filtered);
          return { message: 'Task deleted from Supabase' };
        }
      } catch (err) {
        console.warn('Supabase deleteTask failed or timed out:', err.message);
      }
    }
  }

  // ── 2. Try Python Flask Backend ─────────────────────────────────
  try {
    const response = await fetchWithTimeout(`${API_BASE}/${identifier}`, {
      method: 'DELETE',
    }, 1800);
    if (response.ok) {
      currentConnectionMode = 'server';
      return await response.json();
    }
  } catch {
    // Flask not running
  }

  // ── 3. Fallback to Offline Local Storage ──────────────────────────
  currentConnectionMode = 'offline';
  return deleteLocalTask(taskObj?.id || identifier);
}

/**
 * Sync offline queue when internet connection is restored
 */
export async function syncOfflineQueue() {
  if (isBrowserOffline() || !isSupabaseConfigured()) return;
  const queue = getOfflineQueue();
  if (!queue || queue.length === 0) return;

  const supabase = getSupabaseClient();
  if (!supabase) return;

  clearOfflineQueue();

  for (const item of queue) {
    try {
      if (item.type === 'ADD' && item.task) {
        await supabase.from('tasks').insert([{
          task: item.task.task,
          description: item.task.description || '',
          due_date: item.task.due_date || '',
          category: item.task.category || 'Work',
          priority: item.task.priority || 'Low',
          alarm_time: item.task.alarm_time || '',
          alarm_date: item.task.alarm_date || '',
          completed: item.task.completed || false,
        }]);
      } else if (item.type === 'COMPLETE' && item.id && !String(item.id).startsWith('local_')) {
        await supabase.from('tasks').update({ completed: item.completed }).eq('id', item.id);
      } else if (item.type === 'EDIT' && item.id && !String(item.id).startsWith('local_')) {
        await supabase.from('tasks').update(item.payload).eq('id', item.id);
      } else if (item.type === 'DELETE' && item.id && !String(item.id).startsWith('local_')) {
        await supabase.from('tasks').delete().eq('id', item.id);
      }
    } catch (e) {
      console.warn('Queue sync item error:', e);
    }
  }
}

// Auto-sync when coming back online
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    syncOfflineQueue();
  });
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

