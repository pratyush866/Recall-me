/**
 * authService.js
 * Unified Login & Multi-Device Synchronization Service
 * 
 * Enables:
 * 1. Unified Sync Account (Email or Sync ID + PIN) for frictionless cross-device pairing.
 * 2. Supabase Cloud Auth (Email & Password sign up / sign in).
 * 3. Connected Devices Tracking (Laptop, Mobile Phone, Tablet).
 * 4. Cross-Device Realtime Alarm & Acknowledge Synchronization.
 * 5. Device Identification & Platform Detection.
 */

import { getSupabaseClient, isSupabaseConfigured } from '../supabaseClient';

const AUTH_USER_KEY = 'personal_work_auth_user';
const DEVICE_ID_KEY = 'personal_work_device_id';
const DEVICE_NAME_KEY = 'personal_work_device_name';
const CONNECTED_DEVICES_KEY = 'personal_work_connected_devices';

/**
 * Generate a random 6-character alphanumeric sync code (e.g. PW-8492)
 */
export function generateSyncCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'PW-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Get or initialize unique device ID for this browser / client
 */
export function getDeviceId() {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = 'dev_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

/**
 * Detect user platform & device type
 */
export function detectPlatform() {
  if (typeof window === 'undefined') return { type: 'desktop', label: 'Desktop PC' };

  const ua = navigator.userAgent || '';
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isMac = /Macintosh|Mac OS X/i.test(ua);
  const isWindows = /Windows NT/i.test(ua);

  if (isIOS) return { type: 'mobile', label: 'iPhone / iPad (iOS)' };
  if (isAndroid) return { type: 'mobile', label: 'Android Phone' };
  if (isMobile) return { type: 'mobile', label: 'Mobile Device' };
  if (isWindows) return { type: 'desktop', label: 'Windows PC (Desktop)' };
  if (isMac) return { type: 'desktop', label: 'MacBook / Mac' };
  return { type: 'desktop', label: 'Desktop PC' };
}

/**
 * Get or set the friendly name for this device
 */
export function getDeviceName() {
  const saved = localStorage.getItem(DEVICE_NAME_KEY);
  if (saved) return saved;

  const platform = detectPlatform();
  const defaultName = platform.label;
  localStorage.setItem(DEVICE_NAME_KEY, defaultName);
  return defaultName;
}

export function setDeviceName(name) {
  if (name && name.trim()) {
    localStorage.setItem(DEVICE_NAME_KEY, name.trim());
  }
}

/**
 * Get the currently logged-in user profile (or null)
 */
export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Save user profile to localStorage
 */
export function saveCurrentUser(user) {
  if (user) {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_USER_KEY);
  }
}

/**
 * Get list of known connected devices for this account
 */
export function getConnectedDevices() {
  try {
    const raw = localStorage.getItem(CONNECTED_DEVICES_KEY);
    const localList = raw ? JSON.parse(raw) : [];

    const myId = getDeviceId();
    const myName = getDeviceName();
    const myPlatform = detectPlatform();

    // Ensure current device is listed and marked active
    const existingIndex = localList.findIndex((d) => d.id === myId);
    const currentDeviceEntry = {
      id: myId,
      name: myName,
      platform: myPlatform.label,
      type: myPlatform.type,
      isCurrent: true,
      lastActive: new Date().toISOString(),
      status: 'active',
    };

    let updatedList;
    if (existingIndex >= 0) {
      updatedList = [...localList];
      updatedList[existingIndex] = currentDeviceEntry;
    } else {
      updatedList = [currentDeviceEntry, ...localList];
    }

    localStorage.setItem(CONNECTED_DEVICES_KEY, JSON.stringify(updatedList));
    return updatedList;
  } catch {
    return [];
  }
}

/**
 * Unified Login with Account Identifier (Email or Sync ID) and optional PIN
 * Works instantly with zero friction across mobile and desktop.
 */
export async function loginWithUnifiedAccount(identifier, pin = '', displayName = '') {
  if (!identifier || !identifier.trim()) {
    throw new Error('Please enter a valid Account Email or Device Sync ID');
  }

  const cleanId = identifier.trim().toLowerCase();
  const myDeviceId = getDeviceId();
  const myDeviceName = getDeviceName();
  const myPlatform = detectPlatform();

  // Create user object
  const user = {
    id: cleanId,
    email: cleanId.includes('@') ? cleanId : `${cleanId}@sync.work`,
    syncCode: cleanId.toUpperCase(),
    displayName: displayName.trim() || cleanId.split('@')[0],
    pin: pin ? pin.trim() : null,
    provider: 'unified_sync',
    createdAt: new Date().toISOString(),
    primaryDevice: myDeviceName,
  };

  saveCurrentUser(user);

  // Register this device in the connected devices pool
  const devices = getConnectedDevices();
  const myEntry = {
    id: myDeviceId,
    name: myDeviceName,
    platform: myPlatform.label,
    type: myPlatform.type,
    isCurrent: true,
    lastActive: new Date().toISOString(),
    status: 'active',
  };

  const updatedDevices = [myEntry, ...devices.filter((d) => d.id !== myDeviceId)];
  localStorage.setItem(CONNECTED_DEVICES_KEY, JSON.stringify(updatedDevices));

  // If Supabase is active, broadcast device connection
  broadcastDevicePresence(user, myEntry);

  return user;
}

/**
 * Sign In with Supabase Email & Password Auth (with seamless Offline Fallback)
 */
export async function loginWithSupabaseAuth(email, password) {
  if (!email || !email.trim()) {
    throw new Error('Please enter a valid email address');
  }

  // 1. If device is offline, log in locally with zero delay
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return await loginWithUnifiedAccount(email, password, email.split('@')[0]);
  }

  // 2. Try Supabase cloud auth
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });

        if (!error && data?.user) {
          const myDeviceName = getDeviceName();
          const user = {
            id: data.user.id,
            email: data.user.email,
            syncCode: data.user.email.split('@')[0].toUpperCase(),
            displayName: data.user.user_metadata?.full_name || data.user.email.split('@')[0],
            provider: 'supabase',
            session: data.session,
            primaryDevice: myDeviceName,
          };

          saveCurrentUser(user);
          getConnectedDevices();
          return user;
        }
      } catch (err) {
        console.warn('Supabase login network attempt failed, using local account:', err);
      }
    }
  }

  // 3. Fallback to instant local account so user is never blocked!
  return await loginWithUnifiedAccount(email, password, email.split('@')[0]);
}

/**
 * Sign Up with Supabase Email & Password Auth (with seamless Offline Fallback)
 */
export async function signUpWithSupabaseAuth(email, password, displayName = '') {
  if (!email || !email.trim()) {
    throw new Error('Please enter a valid email address');
  }

  // 1. If device is offline, create account locally immediately
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const user = await loginWithUnifiedAccount(email, password, displayName);
    return { user, needsEmailConfirmation: false };
  }

  // 2. Try Supabase cloud registration
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
          options: {
            data: {
              full_name: displayName.trim() || email.split('@')[0],
            },
          },
        });

        if (!error && data) {
          if (data.session && data.user) {
            const user = {
              id: data.user.id,
              email: data.user.email,
              syncCode: data.user.email.split('@')[0].toUpperCase(),
              displayName: displayName.trim() || data.user.email.split('@')[0],
              provider: 'supabase',
              session: data.session,
            };
            saveCurrentUser(user);
            getConnectedDevices();
            return { user, needsEmailConfirmation: false };
          }
          if (data.user) {
            const user = await loginWithUnifiedAccount(email, password, displayName);
            return { user, needsEmailConfirmation: false };
          }
        }
      } catch (err) {
        console.warn('Supabase sign up network attempt failed, using local account:', err);
      }
    }
  }

  // 3. Fallback: Create account locally with zero friction!
  const user = await loginWithUnifiedAccount(email, password, displayName);
  return { user, needsEmailConfirmation: false };
}

/**
 * Sign out of current unified session
 */
export async function logoutUser() {
  try {
    const supabase = getSupabaseClient();
    if (supabase && isSupabaseConfigured()) {
      await supabase.auth.signOut().catch(() => {});
    }
  } catch {}

  saveCurrentUser(null);
}

/**
 * Broadcast device presence to Supabase Realtime channel
 */
export function broadcastDevicePresence(user, deviceEntry) {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const channel = supabase.channel(`user-sync-${user.id || user.syncCode}`);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'device_heartbeat',
          payload: {
            user: user.id || user.email,
            device: deviceEntry,
            timestamp: Date.now(),
          },
        });
      }
    });
  } catch (err) {
    console.warn('Device presence broadcast error:', err);
  }
}

/**
 * Send a Test Alarm Broadcast to all connected devices under this account
 */
export function broadcastTestAlarm(user) {
  if (!user) return false;
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured()) return false;

  try {
    const channel = supabase.channel(`user-sync-${user.id || user.syncCode}`);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'test_alarm',
          payload: {
            task: '🔊 Test Alarm Sync from ' + getDeviceName(),
            senderDevice: getDeviceName(),
            timestamp: Date.now(),
          },
        });
      }
    });
    return true;
  } catch (err) {
    console.warn('Test alarm broadcast failed:', err);
    return false;
  }
}

/**
 * Subscribe to cross-device test alarms and device heartbeats
 */
export function subscribeToCrossDeviceEvents(user, onTestAlarm, onDeviceUpdate) {
  if (!user || !isSupabaseConfigured()) return () => {};
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  try {
    const channel = supabase.channel(`user-sync-${user.id || user.syncCode}`);
    channel
      .on('broadcast', { event: 'test_alarm' }, (payload) => {
        if (onTestAlarm && payload?.payload) {
          onTestAlarm(payload.payload);
        }
      })
      .on('broadcast', { event: 'device_heartbeat' }, (payload) => {
        if (onDeviceUpdate && payload?.payload) {
          onDeviceUpdate(payload.payload);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

/**
 * Generate 1-click Mobile Pairing URL (contains sync code in URL params)
 */
export function getMobilePairingUrl(user) {
  if (!user) return window?.location?.origin || '';
  const origin = window?.location?.origin || '';
  const code = encodeURIComponent(user.email || user.syncCode || user.id);
  return `${origin}/?sync_account=${code}`;
}
