/**
 * voiceAlarmEngine.js
 * High-precision Talking Alarm (Text-to-Speech) for Personal Work (Recall-me).
 * Speaks task reminders in Hindi, Hinglish, English, or Strict Coach style.
 * Uses native Web Speech Synthesis API — 100% Free, zero latency, no API keys.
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
    lang: 'hi-IN',
  },
  {
    id: 'coach',
    name: '🔥 Strict Coach (Student Mode)',
    badge: '💪 Motivation',
    description: 'Energetic wake-up alert: "अरे उठो! टालमटोल बंद करो!"',
    template: (name, task) =>
      `${name ? name + '! ' : ''}अरे उठो! ${task} शुरू करने का समय हो गया है। टालमटोल बंद करो और तुरंत लग जाओ!`,
    lang: 'hi-IN',
  },
  {
    id: 'english',
    name: 'English Pro',
    badge: '🇬🇧 Classic',
    description: 'Clear professional prompt: "Attention! It is time for your task."',
    template: (name, task) =>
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
 * Find the best available voice matching requested language
 */
function pickBestVoice(targetLang = 'hi-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  // 1. Exact match (e.g. hi-IN or en-IN)
  let voice = voices.find((v) => v.lang === targetLang);
  if (voice) return voice;

  // 2. Prefix match (e.g. 'hi' or 'en')
  const shortLang = targetLang.split('-')[0];
  voice = voices.find((v) => v.lang.startsWith(shortLang));
  if (voice) return voice;

  // 3. Indian English fallback if requested hi but not available
  if (shortLang === 'hi') {
    voice = voices.find((v) => v.lang === 'en-IN' || v.name.toLowerCase().includes('india'));
    if (voice) return voice;
  }

  // 4. Default system voice
  return voices.find((v) => v.default) || voices[0] || null;
}

/**
 * Pre-cache voices when browser is ready
 */
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickBestVoice('hi-IN');
  };
}

/**
 * Stop any ongoing speech immediately
 */
export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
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
  const speechText = styleConfig.template(userName, taskTitle);

  try {
    // Cancel any previous utterance to avoid queue buildup
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = styleConfig.lang;
    utterance.rate = 0.92; // Slightly measured pace for maximum clarity
    utterance.pitch = 1.05;
    utterance.volume = 1.0;

    const voice = pickBestVoice(styleConfig.lang);
    if (voice) {
      utterance.voice = voice;
    }

    // Chrome mobile bug workaround: resume if paused
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    window.speechSynthesis.speak(utterance);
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
  return speakAlarmAnnouncement('गणित का रिवीज़न और असाइनमेंट', styleId, userName);
}
