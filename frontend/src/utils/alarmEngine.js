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
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return await Notification.requestPermission();
}

export function showTaskNotification(taskTitle, taskCategory = 'Task', priority = 'Medium') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const priorityEmoji = { High: '🔴', Medium: '🟡', Low: '🟢' }[priority] || '🔔';

  try {
    const notification = new Notification('⏰ Personal Work Reminder', {
      body: `${priorityEmoji} ${taskTitle}\n📁 ${taskCategory}`,
      icon: '/pwa-icon.svg',
      badge: '/pwa-icon.svg',
      tag: `personal-work-${taskTitle}`,
      requireInteraction: true,
    });

    setTimeout(() => notification.close(), 14000);
  } catch (err) {
    console.warn('Personal Work: Notification failed', err);
  }
}

// ─── Alarm Checker ────────────────────────────────────────────────────────────

const alreadyFired = new Set();

export function checkAlarms(tasks, onAlarmFired) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const nowMinutes = currentHour * 60 + currentMinute;
  const nowStr = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`;
  const todayStr = getLocalDateString(now);

  tasks.forEach((task, index) => {
    if (task.completed) return;
    if (!task.alarm_time) return;

    const cleanAlarmTime = String(task.alarm_time).trim().slice(0, 5);
    const alarmDate = task.alarm_date || task.due_date || todayStr;
    const taskId = task.id || task.created_at || `${index}-${task.task}`;
    const alarmKey = `${taskId}-${alarmDate}-${cleanAlarmTime}`;

    if (alreadyFired.has(alarmKey)) return;

    if (alarmDate === todayStr) {
      const [h, m] = cleanAlarmTime.split(':').map(Number);
      const alarmMinutes = h * 60 + m;

      // Exact match or within 1 minute grace window
      if (cleanAlarmTime === nowStr || nowMinutes === alarmMinutes || (nowMinutes - alarmMinutes === 1)) {
        alreadyFired.add(alarmKey);
        playAlarmSound();
        // Voice Announcement (TTS) starts after a pleasant 800ms chime delay
        setTimeout(() => {
          speakAlarmAnnouncement(task);
        }, 800);
        showTaskNotification(task.task, task.category || 'Task', task.priority || 'Medium');
        if (onAlarmFired) onAlarmFired(task, index);
      }
    }
  });
}

export function isAlarmOverdue(task) {
  if (task.completed || !task.alarm_time) return false;
  const now = new Date();
  const today = getLocalDateString(now);
  const alarmDate = task.alarm_date || task.due_date || today;

  if (alarmDate < today) return true;
  if (alarmDate === today) {
    const cleanAlarmTime = String(task.alarm_time).trim().slice(0, 5);
    const [h, m] = cleanAlarmTime.split(':').map(Number);
    const alarmMinutes = h * 60 + m;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return alarmMinutes < nowMinutes;
  }
  return false;
}
