/**
 * AlarmEngine.js
 * Handles sound alerts + browser push notifications for Personal Work reminders.
 * Includes multiple Web Audio synthesized alarm tones!
 */

import { getLocalDateString } from './dateUtils';
import {
  speakAlarmAnnouncement,
  stopSpeaking,
  getVoiceAlarmSettings,
  saveVoiceAlarmSettings,
  testVoiceAlarm,
  VOICE_STYLES,
} from './voiceAlarmEngine';

export {
  speakAlarmAnnouncement,
  stopSpeaking,
  getVoiceAlarmSettings,
  saveVoiceAlarmSettings,
  testVoiceAlarm,
  VOICE_STYLES,
};

// ─── Tone Definitions ────────────────────────────────────────────────────────
export const ALARM_TONES = [
  {
    id: 'chime',
    name: 'Gentle Chime',
    emoji: '🔔',
    description: 'Pleasant major chord bells — calm & relaxing',
  },
  {
    id: 'digital',
    name: 'Digital Alarm',
    emoji: '⏰',
    description: 'Classic wake-up digital beeps — high alert',
  },
  {
    id: 'melody',
    name: 'Ascending Melody',
    emoji: '🎶',
    description: 'Uplifting modern harmonic notes',
  },
  {
    id: 'cyber',
    name: 'Cyber Pulse',
    emoji: '⚡',
    description: 'Futuristic sci-fi energy laser chime',
  },
];

const SOUND_PREF_KEY = 'personal_work_alarm_tone';

export function getAlarmTone() {
  return localStorage.getItem(SOUND_PREF_KEY) || 'chime';
}

export function setAlarmTone(toneId) {
  localStorage.setItem(SOUND_PREF_KEY, toneId);
}

// ─── Sound Engine (Web Audio API) ────────────────────────────────────────────
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

/**
 * Play a specific synthesized tone
 */
export function playTonePreview(toneId) {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const now = ctx.currentTime;

    switch (toneId) {
      case 'digital': {
        // Digital alarm: 3 double beeps
        [0, 0.12, 0.35, 0.47, 0.7, 0.82].forEach((offset) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'square';
          osc.frequency.setValueAtTime(987.77, now + offset); // B5
          gain.gain.setValueAtTime(0.18, now + offset);
          gain.gain.setValueAtTime(0, now + offset + 0.08);
          osc.start(now + offset);
          osc.stop(now + offset + 0.09);
        });
        break;
      }

      case 'melody': {
        // Uplifting melody: D5, F#5, A5, D6, E6
        const notes = [587.33, 739.99, 880.0, 1174.66, 1318.51];
        const gaps = [0, 0.16, 0.32, 0.48, 0.68];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + gaps[i]);
          gain.gain.setValueAtTime(0, now + gaps[i]);
          gain.gain.linearRampToValueAtTime(0.3, now + gaps[i] + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + gaps[i] + 0.35);
          osc.start(now + gaps[i]);
          osc.stop(now + gaps[i] + 0.38);
        });
        break;
      }

      case 'cyber': {
        // Cyber pulse: Frequency modulation sweep
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.5);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.65);
        break;
      }

      case 'chime':
      default: {
        // Gentle chime: C5, E5, G5, C6
        const notes = [523.25, 659.25, 783.99, 1046.5];
        const durations = [0.2, 0.2, 0.2, 0.6];
        const gaps = [0, 0.18, 0.36, 0.56];

        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gainNode = ctx.createGain();
          osc.connect(gainNode);
          gainNode.connect(ctx.destination);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + gaps[i]);
          gainNode.gain.setValueAtTime(0, now + gaps[i]);
          gainNode.gain.linearRampToValueAtTime(0.35, now + gaps[i] + 0.03);
          gainNode.gain.exponentialRampToValueAtTime(0.001, now + gaps[i] + durations[i]);
          osc.start(now + gaps[i]);
          osc.stop(now + gaps[i] + durations[i] + 0.05);
        });
        break;
      }
    }
  } catch (err) {
    console.warn('Could not play tone preview:', err);
  }
}

/**
 * Play user's preferred alarm sound (repeats twice for emphasis)
 */
export function playAlarmSound() {
  const toneId = getAlarmTone();
  playTonePreview(toneId);

  // Phone vibration on mobile devices
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate([400, 150, 400, 150, 600]);
    } catch {}
  }

  // Repeat once after 1.25s
  setTimeout(() => {
    playTonePreview(toneId);
  }, 1250);
}

// Auto-unlock AudioContext on first touch or click
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    } catch {}
    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('click', unlockAudio, { passive: true, once: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true, once: true });
  window.addEventListener('keydown', unlockAudio, { passive: true, once: true });
}

// ─── Browser Notification ─────────────────────────────────────────────────────

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'default';
  }
}

/**
 * Show push notification via Service Worker (Android & Desktop PWA) with Window.Notification fallback
 */
export async function showTaskNotification(taskTitle, taskCategory = 'Task', priority = 'Medium') {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const priorityEmoji = { High: '🔴', Medium: '🟡', Low: '🟢' }[priority] || '🔔';
  const title = `⏰ Reminder: ${taskTitle}`;
  const options = {
    body: `${priorityEmoji} ${taskTitle}\n📁 Category: ${taskCategory}`,
    icon: '/pwa-icon.svg',
    badge: '/pwa-icon.svg',
    tag: `task-${encodeURIComponent(taskTitle)}-${Date.now()}`,
    requireInteraction: true,
    vibrate: [300, 100, 300],
    data: { url: '/' },
  };

  // 1. Try Service Worker showNotification (vital for Android & PWA installed mode)
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, options);
        return;
      }
    } catch (swErr) {
      console.warn('SW notification fallback to Notification API:', swErr);
    }
  }

  // 2. Standard Window Notification fallback
  try {
    const notification = new Notification(title, options);
    notification.onclick = () => {
      try {
        window.focus();
        notification.close();
      } catch {}
    };
    setTimeout(() => {
      try { notification.close(); } catch {}
    }, 15000);
  } catch (err) {
    console.warn('Personal Work: Notification failed', err);
  }
}

// ─── Time Parsing Utility ───────────────────────────────────────────────────

/**
 * Converts any time string to minutes from midnight (0..1439).
 * Supports: "09:30", "9:30", "14:45", "02:45 PM", "9:00 AM", "12:00 PM", "12:00 AM", "09:30:00"
 */
export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const str = String(timeStr).trim();
  const isPM = /pm/i.test(str);
  const isAM = /am/i.test(str);
  const clean = str.replace(/[^\d:]/g, '');
  const parts = clean.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return null;

  let hours = parts[0];
  const minutes = parts[1];

  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

// ─── Alarm Checker with Cross-Device Sync & Turned-Off Device Recovery ────────

const alreadyFired = new Set();
const missedFired = new Set();

// Initialize from sessionStorage if available
if (typeof sessionStorage !== 'undefined') {
  try {
    const savedFired = sessionStorage.getItem('personal_work_alarms_fired_session');
    if (savedFired) {
      JSON.parse(savedFired).forEach((k) => alreadyFired.add(k));
    }
  } catch {}
}

function markAlarmAsFired(key) {
  alreadyFired.add(key);
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem('personal_work_alarms_fired_session', JSON.stringify(Array.from(alreadyFired)));
    } catch {}
  }
}

/**
 * Reset fired alarms set (useful on reload / account change)
 */
export function resetAlarmFiredCache() {
  alreadyFired.clear();
  missedFired.clear();
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem('personal_work_alarms_fired_session');
    } catch {}
  }
}

/**
 * Check active alarms for immediate trigger
 */
export function checkAlarms(tasks, onAlarmFired) {
  if (!tasks || !Array.isArray(tasks)) return;

  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const nowMinutes = currentHour * 60 + currentMinute;
  const todayStr = getLocalDateString(now);

  tasks.forEach((task, index) => {
    if (task.completed) return;
    if (!task.alarm_time) return;
    // Cross-device sync check: If dismissed on phone or other device, don't ring
    if (task.acknowledged_at) return;

    const alarmMinutes = parseTimeToMinutes(task.alarm_time);
    if (alarmMinutes === null) return;

    // Resolve target alarm date:
    // 1. If explicit alarm_date is set, use that date.
    // 2. If no alarm_date, default to today so reminder triggers reliably.
    let alarmDate = todayStr;
    if (task.alarm_date && String(task.alarm_date).trim()) {
      alarmDate = String(task.alarm_date).trim();
    } else if (task.due_date && String(task.due_date).trim() === todayStr) {
      alarmDate = todayStr;
    }

    const taskId = task.id || task.created_at || `${index}-${task.task}`;
    const alarmKey = `${taskId}-${alarmDate}-${alarmMinutes}`;

    if (alreadyFired.has(alarmKey)) return;

    if (alarmDate === todayStr) {
      const diff = nowMinutes - alarmMinutes;

      // Exact match or within 3-minute grace window to counter browser sleep / background tab throttling
      if (diff >= 0 && diff <= 3) {
        markAlarmAsFired(alarmKey);
        playAlarmSound();

        // Voice Announcement (TTS) starts after an 800ms chime delay
        setTimeout(() => {
          speakAlarmAnnouncement(task);
        }, 800);

        showTaskNotification(task.task, task.category || 'Task', task.priority || 'Medium');
        if (onAlarmFired) onAlarmFired(task, index);
      }
    }
  });
}

/**
 * Reliable Missed Alarms Catch-up Engine (Device Turned Off Recovery)
 * If a desktop or mobile device was powered off when the alarm time arrived,
 * this function catches all missed uncompleted reminders as soon as the device powers on!
 */
export function checkMissedAlarms(tasks, onMissedAlarm) {
  if (!tasks || !Array.isArray(tasks)) return;

  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const nowMinutes = currentHour * 60 + currentMinute;
  const todayStr = getLocalDateString(now);

  tasks.forEach((task, index) => {
    if (task.completed) return;
    if (!task.alarm_time) return;
    // If user already dismissed it on another connected active device, don't bother
    if (task.acknowledged_at) return;

    const alarmMinutes = parseTimeToMinutes(task.alarm_time);
    if (alarmMinutes === null) return;

    let alarmDate = todayStr;
    if (task.alarm_date && String(task.alarm_date).trim()) {
      alarmDate = String(task.alarm_date).trim();
    } else if (task.due_date && String(task.due_date).trim() === todayStr) {
      alarmDate = todayStr;
    }

    const taskId = task.id || task.created_at || `${index}-${task.task}`;
    const missedKey = `missed-${taskId}-${alarmDate}-${alarmMinutes}`;

    if (missedFired.has(missedKey)) return;

    // Check if the alarm was due today in the past (> 3 minutes ago so it doesn't overlap with regular alarm)
    if (alarmDate === todayStr) {
      const diff = nowMinutes - alarmMinutes;

      // If scheduled time was earlier today (> 3 minutes ago)
      if (diff > 3) {
        missedFired.add(missedKey);

        showTaskNotification(
          `Missed: ${task.task}`,
          `Was scheduled for ${task.alarm_time} (${diff} min ago)`,
          task.priority || 'High'
        );

        if (onMissedAlarm) {
          onMissedAlarm(task, diff, index);
        }
      }
    }
  });
}

export function isAlarmOverdue(task) {
  if (task.completed || !task.alarm_time) return false;
  const now = new Date();
  const today = getLocalDateString(now);
  let alarmDate = today;
  if (task.alarm_date && String(task.alarm_date).trim()) {
    alarmDate = String(task.alarm_date).trim();
  } else if (task.due_date && String(task.due_date).trim() === today) {
    alarmDate = today;
  }

  if (alarmDate < today) return true;
  if (alarmDate === today) {
    const alarmMinutes = parseTimeToMinutes(task.alarm_time);
    if (alarmMinutes === null) return false;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return alarmMinutes < nowMinutes;
  }
  return false;
}


