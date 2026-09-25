/**
 * nlpTaskParser.js
 * Smart Natural Language & Hinglish Task Parser for Recall-me.
 * Automatically extracts Clean Title, Due Date, Alarm Time, Priority, and Category
 * from spoken or typed English, Hindi, and Hinglish.
 */

import { getLocalDateString, getTomorrowDateString } from './dateUtils';

const DAY_MAP = {
  sunday: 0, raviwar: 0, itwar: 0,
  monday: 1, somwar: 1, somvaar: 1,
  tuesday: 2, mangalwar: 2, mangalvaar: 2,
  wednesday: 3, budhwar: 3, budhvaar: 3,
  thursday: 4, guruwar: 4, veervar: 4, brihaspatiwar: 4,
  friday: 5, shukrawar: 5, shukravaar: 5,
  saturday: 6, shaniwar: 6, shanivaar: 6,
};

const MONTH_MAP = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Format Date object to YYYY-MM-DD using local time
 */
function toDateStr(d) {
  return getLocalDateString(d);
}

/**
 * Main NLP Parsing Function
 */
export function parseNaturalLanguageTask(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return {
      cleanTitle: '',
      dueDate: '',
      alarmTime: '',
      alarmDate: '',
      priority: 'Medium',
      category: 'Work',
      hasDetections: false,
      detectedChips: [],
    };
  }

  const original = rawText.trim();
  let text = original.toLowerCase();
  let matchedSpans = [];

  let detectedDate = '';
  let detectedTime = '';
  let detectedPriority = null;
  let detectedCategory = null;
  const chips = [];

  const now = new Date();

  // ─── 1. PARSE DATES (Hinglish & English) ───────────────────────────────────

  // 'today' / 'aaj' / 'aaj hi'
  const todayMatch = text.match(/\b(today|aaj\s*hi|aaj)\b/i);
  if (todayMatch) {
    detectedDate = toDateStr(now);
    matchedSpans.push(todayMatch[0]);
    chips.push({ type: 'date', label: 'Today', icon: '📅' });
  }

  // 'tomorrow' / 'kal' / 'kal ko'
  if (!detectedDate) {
    const tmrMatch = text.match(/\b(tomorrow|kal\s*ko|kal)\b/i);
    if (tmrMatch) {
      detectedDate = getTomorrowDateString();
      matchedSpans.push(tmrMatch[0]);
      chips.push({ type: 'date', label: 'Tomorrow', icon: '📅' });
    }
  }

  // 'parson' (day after tomorrow)
  if (!detectedDate) {
    const parsonMatch = text.match(/\b(day\s*after\s*tomorrow|parson|tarson)\b/i);
    if (parsonMatch) {
      const target = new Date();
      const addDays = parsonMatch[0].includes('tarson') ? 3 : 2;
      target.setDate(target.getDate() + addDays);
      detectedDate = toDateStr(target);
      matchedSpans.push(parsonMatch[0]);
      chips.push({
        type: 'date',
        label: addDays === 3 ? 'In 3 days' : 'Day After Tomorrow',
        icon: '📅',
      });
    }
  }

  // Days of the week (e.g. 'Monday', 'Somwar', 'Friday', 'Shukrawar')
  if (!detectedDate) {
    for (const [dayName, dayIndex] of Object.entries(DAY_MAP)) {
      const dayRegex = new RegExp(`\\b(on\\s+)?(${dayName})\\b`, 'i');
      const match = text.match(dayRegex);
      if (match) {
        const target = new Date();
        const currentDay = target.getDay();
        let diff = dayIndex - currentDay;
        if (diff <= 0) diff += 7; // Next occurrence
        target.setDate(target.getDate() + diff);
        detectedDate = toDateStr(target);
        matchedSpans.push(match[0]);
        chips.push({
          type: 'date',
          label: dayName.charAt(0).toUpperCase() + dayName.slice(1),
          icon: '📅',
        });
        break;
      }
    }
  }

  // Specific Calendar Date (e.g. '25 sep', '15th august', '10 october')
  if (!detectedDate) {
    const datePattern = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\b/i;
    const dateMatch = text.match(datePattern);
    if (dateMatch) {
      const dayNum = parseInt(dateMatch[1], 10);
      const monthStr = dateMatch[2].toLowerCase();
      if (MONTH_MAP[monthStr] !== undefined && dayNum >= 1 && dayNum <= 31) {
        const target = new Date(now.getFullYear(), MONTH_MAP[monthStr], dayNum);
        if (target < now) {
          target.setFullYear(target.getFullYear() + 1); // Next year if already passed
        }
        detectedDate = toDateStr(target);
        matchedSpans.push(dateMatch[0]);
        chips.push({
          type: 'date',
          label: `${dayNum} ${dateMatch[2].toUpperCase()}`,
          icon: '📅',
        });
      }
    }
  }

  // Relative Days: 'in 2 days', '3 din baad'
  if (!detectedDate) {
    const relDaysMatch = text.match(/\b(?:in\s+)?(\d+)\s*(?:days?|din\s*baad)\b/i);
    if (relDaysMatch) {
      const numDays = parseInt(relDaysMatch[1], 10);
      if (numDays > 0 && numDays <= 365) {
        const target = new Date();
        target.setDate(target.getDate() + numDays);
        detectedDate = toDateStr(target);
        matchedSpans.push(relDaysMatch[0]);
        chips.push({ type: 'date', label: `In ${numDays} days`, icon: '📅' });
      }
    }
  }

  // ─── 2. PARSE TIMES (Hinglish & English) ───────────────────────────────────

  // Standard 12-hour: '5pm', '5:30 pm', '9am', '10:15 am'
  const time12Match = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (time12Match) {
    let hours = parseInt(time12Match[1], 10);
    const minutes = time12Match[2] ? parseInt(time12Match[2], 10) : 0;
    const isPm = time12Match[3].toLowerCase() === 'pm';

    if (isPm && hours < 12) hours += 12;
    if (!isPm && hours === 12) hours = 0;

    detectedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    matchedSpans.push(time12Match[0]);
    chips.push({
      type: 'time',
      label: `${time12Match[1]}${time12Match[2] ? ':' + time12Match[2] : ':00'} ${time12Match[3].toUpperCase()}`,
      icon: '⏰',
    });
  }

  // Hinglish Colloquial: 'subah 8 baje', 'shaam 6 baje', 'dopahar 2:30', 'raat 9 baje'
  if (!detectedTime) {
    const hinglishTimeMatch = text.match(
      /\b(subah|dopahar|dopehar|shaam|sham|raat)\s*(?:ko\s*)?(\d{1,2})(?::(\d{2}))?\s*(?:baje)?\b/i
    );
    if (hinglishTimeMatch) {
      const period = hinglishTimeMatch[1].toLowerCase();
      let hours = parseInt(hinglishTimeMatch[2], 10);
      const minutes = hinglishTimeMatch[3] ? parseInt(hinglishTimeMatch[3], 10) : 0;

      if (['shaam', 'sham', 'raat', 'dopahar', 'dopehar'].includes(period)) {
        if (hours < 12) hours += 12;
      } else if (period === 'subah') {
        if (hours === 12) hours = 0;
      }

      detectedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
      matchedSpans.push(hinglishTimeMatch[0]);
      chips.push({
        type: 'time',
        label: `${hinglishTimeMatch[2]}${hinglishTimeMatch[3] ? ':' + hinglishTimeMatch[3] : ':00'} ${period.toUpperCase()}`,
        icon: '⏰',
      });
    }
  }

  // Generic '4 baje' or '11 baje'
  if (!detectedTime) {
    const bajeMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*baje\b/i);
    if (bajeMatch) {
      let hours = parseInt(bajeMatch[1], 10);
      const minutes = bajeMatch[2] ? parseInt(bajeMatch[2], 10) : 0;

      // Smart inference: 1 to 6 usually means afternoon/evening PM (1 PM to 6 PM)
      if (hours >= 1 && hours <= 6) {
        hours += 12;
      }

      detectedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
      matchedSpans.push(bajeMatch[0]);
      chips.push({
        type: 'time',
        label: `${bajeMatch[1]}${bajeMatch[2] ? ':' + bajeMatch[2] : ':00'} ${hours >= 12 ? 'PM' : 'AM'}`,
        icon: '⏰',
      });
    }
  }

  // Relative Minutes: 'in 30 mins', '15 minute baad'
  if (!detectedTime) {
    const relMinMatch = text.match(/\b(?:in\s+)?(\d+)\s*(?:mins?|minutes?|minute\s*baad)\b/i);
    if (relMinMatch) {
      const addMins = parseInt(relMinMatch[1], 10);
      const future = new Date();
      future.setMinutes(future.getMinutes() + addMins);
      detectedTime = `${String(future.getHours()).padStart(2, '0')}:${String(future.getMinutes()).padStart(2, '0')}`;
      if (!detectedDate) detectedDate = toDateStr(future);
      matchedSpans.push(relMinMatch[0]);
      chips.push({ type: 'time', label: `In ${addMins}m`, icon: '⏰' });
    }
  }

  // If time was detected without a date, default date to today or tomorrow if time passed
  if (detectedTime && !detectedDate) {
    const [h, m] = detectedTime.split(':').map(Number);
    const targetMin = h * 60 + m;
    const nowMin = now.getHours() * 60 + now.getMinutes();
    if (targetMin <= nowMin) {
      detectedDate = getTomorrowDateString(); // If time has passed today, schedule for tomorrow
    } else {
      detectedDate = toDateStr(now);
    }
  }

  // ─── 3. PARSE PRIORITY ────────────────────────────────────────────────────
  const highPriorityMatch = text.match(/\b(urgent|emergency|zaroori|bahut\s*zaroori|asap|high\s*priority|important|turant|jaldi)\b/i);
  const lowPriorityMatch = text.match(/\b(low\s*priority|whenever|fursat\s*me|baad\s*me|aaram\s*se)\b/i);

  if (highPriorityMatch) {
    detectedPriority = 'High';
    matchedSpans.push(highPriorityMatch[0]);
    chips.push({ type: 'priority', label: 'High Priority', color: 'rose', icon: '🔴' });
  } else if (lowPriorityMatch) {
    detectedPriority = 'Low';
    matchedSpans.push(lowPriorityMatch[0]);
    chips.push({ type: 'priority', label: 'Low Priority', color: 'emerald', icon: '🟢' });
  }

  // ─── 4. PARSE CATEGORY ────────────────────────────────────────────────────
  const categoryRules = [
    {
      cat: 'Study',
      regex: /\b(study|padhai|exam|test|quiz|assignment|homework|maths|physics|chemistry|biology|revision|chapter|class|lecture|notes|subject|college|school)\b/i,
      icon: '📚',
    },
    {
      cat: 'Health',
      regex: /\b(gym|workout|walk|running|exercise|yoga|doctor|medicine|dawa|water|paani|diet|sleep|hospital)\b/i,
      icon: '💊',
    },
    {
      cat: 'Finance',
      regex: /\b(bank|bill|electricity|rent|salary|money|paise|fee|fees|investment|tax|recharge|emi|payment)\b/i,
      icon: '💰',
    },
    {
      cat: 'Work',
      regex: /\b(office|meeting|client|project|code|deploy|bug|report|presentation|email|kam|kaam|interview)\b/i,
      icon: '💼',
    },
    {
      cat: 'Personal',
      regex: /\b(ghar|family|mummy|papa|bhai|behan|friend|call|grocery|shopping|movie|travel|market|bazaar)\b/i,
      icon: '🏠',
    },
  ];

  for (const rule of categoryRules) {
    const match = text.match(rule.regex);
    if (match) {
      detectedCategory = rule.cat;
      chips.push({ type: 'category', label: rule.cat, color: 'indigo', icon: rule.icon });
      break;
    }
  }

  // ─── 5. CLEAN TITLE ───────────────────────────────────────────────────────
  // Remove matched temporal and priority keywords from clean title
  let clean = original;
  matchedSpans.forEach((span) => {
    const reg = new RegExp(`\\b${escapeRegExp(span)}\\b`, 'gi');
    clean = clean.replace(reg, ' ');
  });

  // Clean trailing punctuation or filler prepositions like 'at', 'on', 'ko', 'hai'
  clean = clean
    .replace(/\b(at|on|ko|hai|karna|hoga|karein)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[,.:;\-\s]+|[,.:;\-\s]+$/g, '')
    .trim();

  // If clean title becomes empty, fallback to original
  if (!clean || clean.length < 2) {
    clean = original;
  } else {
    // Capitalize first letter
    clean = clean.charAt(0).toUpperCase() + clean.slice(1);
  }

  return {
    cleanTitle: clean,
    dueDate: detectedDate || '',
    alarmTime: detectedTime || '',
    alarmDate: detectedDate || '',
    priority: detectedPriority || 'Medium',
    category: detectedCategory || 'Work',
    hasDetections: chips.length > 0,
    detectedChips: chips,
  };
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
