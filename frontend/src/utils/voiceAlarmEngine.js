/**
 * voiceAlarmEngine.js
 * High-precision Talking Alarm (Text-to-Speech) for Personal Work (Recall-me).
 * Speaks task reminders in Hindi, Hinglish, English, or Strict Coach style.
 * Uses native Web Speech Synthesis API — 100% Free, zero latency, runs 100% offline.
 */

const VOICE_ENABLED_KEY = 'personal_work_voice_alarm_enabled';
const VOICE_STYLE_KEY = 'personal_work_voice_alarm_style';
const USER_NAME_KEY = 'personal_work_voice_user_name';

export const VOICE_STYLES = [
  {
    id: 'hinglish',
    name: 'देसी Hinglish',
    badge: '🇮🇳 Popular',
    description: 'Friendly Indian reminder: "ध्यान दीजिए, आपके टास्क का समय हो गया है!"',
    template: (name, task) =>
      `${name ? name + ', ' : ''}ध्यान दीजिए! आपके टास्क, ${task}, का समय हो गया है। कृपया अपना काम पूरा करें!`,
    fallbackTemplate: (name, task) =>
      `Attention ${name ? name : 'please'}! It is time for your task, ${task}. Please complete your work now!`,
    lang: 'hi-IN',
  },
  {
    id: 'coach',
    name: '🔥 Strict Coach (Student Mode)',
    badge: '💪 Motivation',
    description: 'Energetic wake-up alert: "अरे उठो! टालमटोल बंद करो!"',
    template: (name, task) =>
      `${name ? name + '! ' : ''}अरे उठो! ${task} शुरू करने का समय हो गया है। टालमटोल बंद करो और तुरंत लग जाओ!`,
    fallbackTemplate: (name, task) =>
      `Wake up ${name ? name : ''}! It is time to start ${task}. Stop procrastinating and get it done now!`,
    lang: 'hi-IN',
  },
  {
    id: 'english',
    name: 'English Pro',
    badge: '🇬🇧 Classic',
    description: 'Clear professional prompt: "Attention! It is time for your task."',
    template: (name, task) =>
      `Attention ${name ? name : 'please'}! It is time for your scheduled task: ${task}. Please complete it now.`,
    fallbackTemplate: (name, task) =>
      `Attention ${name ? name : 'please'}! It is time for your scheduled task: ${task}. Please complete it now.`,
    lang: 'en-IN',
  },
  {
    id: 'hindi',
    name: 'शुद्ध हिन्दी (Pure Hindi)',
    badge: '🕉️ Hindi',
    description: 'Polite formal Hindi: "स्मरण रहे, आपके कार्य का समय हो चुका है।"',
    template: (name, task) =>
      `${name ? 'श्रीमान ' + name + ', ' : ''}स्मरण रहे! आपके कार्य, ${task}, का निर्धारित समय हो चुका है।`,
    fallbackTemplate: (name, task) =>
      `Reminder for ${name ? name : 'you'}! Your scheduled task, ${task}, is due now.`,
    lang: 'hi-IN',
  },
];

export function getVoiceAlarmSettings() {
  if (typeof window === 'undefined') {
    return { enabled: true, style: 'hinglish', userName: 'Pratyush' };
  }
  const enabledStr = localStorage.getItem(VOICE_ENABLED_KEY);
  const enabled = enabledStr === null ? true : enabledStr === 'true';
  const style = localStorage.getItem(VOICE_STYLE_KEY) || 'hinglish';
  const userName = localStorage.getItem(USER_NAME_KEY) ?? 'Pratyush';

  return { enabled, style, userName };
}

export function saveVoiceAlarmSettings({ enabled, style, userName }) {
  if (typeof window === 'undefined') return;
  if (typeof enabled === 'boolean') {
    localStorage.setItem(VOICE_ENABLED_KEY, String(enabled));
  }
  if (style) {
    localStorage.setItem(VOICE_STYLE_KEY, style);
  }
  if (typeof userName === 'string') {
    localStorage.setItem(USER_NAME_KEY, userName.trim());
  }
}

/**
 * Find the best available voice matching requested language.
 * Returns { voice, isNativeMatch: boolean }
 */
let cachedVoices = [];

function loadVoices() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    cachedVoices = window.speechSynthesis.getVoices() || [];
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    loadVoices();
  };
}

/**
 * Find the best available voice matching requested language.
 * Returns { voice, isNativeMatch: boolean }
 */
function pickBestVoice(targetLang = 'hi-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, isNativeMatch: false };
  }

  let voices = cachedVoices;
  if (!voices || voices.length === 0) {
    voices = window.speechSynthesis.getVoices() || [];
    cachedVoices = voices;
  }

  if (!voices || voices.length === 0) {
    return { voice: null, isNativeMatch: false };
  }

  // 1. Exact match (e.g. hi-IN or en-IN)
  let voice = voices.find((v) => v.lang === targetLang || v.lang.replace('_', '-') === targetLang);
  if (voice) return { voice, isNativeMatch: true };

  // 2. Prefix match (e.g. 'hi')
  const shortLang = targetLang.split('-')[0];
  voice = voices.find((v) => v.lang.startsWith(shortLang));
  if (voice) return { voice, isNativeMatch: true };

  // 3. Indian English voice if Hindi voice is not installed on this OS
  if (shortLang === 'hi') {
    voice = voices.find(
      (v) =>
        v.lang === 'en-IN' ||
        (v.name && v.name.toLowerCase().includes('india')) ||
        (v.name && v.name.toLowerCase().includes('hindi'))
    );
    if (voice) return { voice, isNativeMatch: false };
  }

  // 4. Default system voice (English US/UK/default)
  voice = voices.find((v) => v.default) || voices[0] || null;
  return { voice, isNativeMatch: false };
}

/**
 * Stop any ongoing speech immediately
 */
export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      if (window.__recallVoiceResumeInterval) {
        clearInterval(window.__recallVoiceResumeInterval);
        window.__recallVoiceResumeInterval = null;
      }
    } catch {}
  }
}

/**
 * Speak the alarm announcement for a given task
 */
export function speakAlarmAnnouncement(taskInput, customStyle = null, customName = null) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  const { enabled, style: storedStyle, userName: storedName } = getVoiceAlarmSettings();
  if (!enabled && !customStyle) {
    return false; // User disabled voice alarm
  }

  const styleId = customStyle || storedStyle;
  const userName = customName !== null ? customName : storedName;
  const taskTitle = typeof taskInput === 'string' ? taskInput : (taskInput?.task || 'Task');

  const styleConfig = VOICE_STYLES.find((s) => s.id === styleId) || VOICE_STYLES[0];

  try {
    // 1. Cancel previous speech to prevent overlap
    window.speechSynthesis.cancel();
    if (window.__recallVoiceResumeInterval) {
      clearInterval(window.__recallVoiceResumeInterval);
      window.__recallVoiceResumeInterval = null;
    }

    // Check if matching voice exists on this machine
    const { voice, isNativeMatch } = pickBestVoice(styleConfig.lang);

    // If Hindi voice is not installed on Windows, use phonetic English fallback so speech doesn't fail!
    let speechText;
    let speechLang;
    if (styleConfig.lang.startsWith('hi') && !isNativeMatch) {
      speechText = styleConfig.fallbackTemplate(userName, taskTitle);
      speechLang = voice?.lang || 'en-US';
    } else {
      speechText = styleConfig.template(userName, taskTitle);
      speechLang = styleConfig.lang;
    }

    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = speechLang;
    utterance.rate = 0.95; // Clear natural pace
    utterance.pitch = 1.05;
    utterance.volume = 1.0;

    if (voice) {
      utterance.voice = voice;
    }

    // Retain global reference so browser garbage collector doesn't stop it mid-sentence
    window.__recallVoiceUtterance = utterance;

    utterance.onend = () => {
      window.__recallVoiceUtterance = null;
      if (window.__recallVoiceResumeInterval) {
        clearInterval(window.__recallVoiceResumeInterval);
        window.__recallVoiceResumeInterval = null;
      }
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      window.__recallVoiceUtterance = null;
      if (window.__recallVoiceResumeInterval) {
        clearInterval(window.__recallVoiceResumeInterval);
        window.__recallVoiceResumeInterval = null;
      }
    };

    // CRUCIAL: In Chromium (Chrome/Edge on Windows), calling speak() immediately after cancel()
    // synchronously will discard the new utterance! A 60ms delay ensures speech queue is clear.
    setTimeout(() => {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utterance);

        // Keep-alive interval for Chromium to prevent silent pauses during speech
        window.__recallVoiceResumeInterval = setInterval(() => {
          if (!window.speechSynthesis.speaking) {
            clearInterval(window.__recallVoiceResumeInterval);
            window.__recallVoiceResumeInterval = null;
          } else if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        }, 1000);
      } catch (speakErr) {
        console.warn('Delayed speech speak error:', speakErr);
      }
    }, 60);

    return speechText;
  } catch (err) {
    console.warn('Voice Alarm speech failed:', err);
    return false;
  }
}

/**
 * Test voice preview for Settings
 */
export function testVoiceAlarm(styleId, userName) {
  return speakAlarmAnnouncement('Daily Task Reminder', styleId, userName);
}
