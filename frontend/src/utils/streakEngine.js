/**
 * Daily Habit Streak Engine for Personal Work
 * Tracks consecutive daily goal completions to keep user motivated!
 */

const STREAK_COUNT_KEY = 'personal_work_streak_count';
const LAST_DATE_KEY = 'personal_work_last_streak_date';

function getTodayDateStr() {
  return new Date().toISOString().split('T')[0];
}

function getYesterdayDateStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

export function getStreak() {
  try {
    const count = parseInt(localStorage.getItem(STREAK_COUNT_KEY) || '0', 10);
    const lastDate = localStorage.getItem(LAST_DATE_KEY) || '';
    const today = getTodayDateStr();
    const yesterday = getYesterdayDateStr();

    // If completed today or yesterday, streak is alive
    if (lastDate === today || lastDate === yesterday) {
      return { count, activeToday: lastDate === today };
    }

    // Otherwise streak broken (more than 1 day passed)
    if (lastDate && lastDate < yesterday) {
      return { count: 0, activeToday: false };
    }

    return { count, activeToday: false };
  } catch (err) {
    console.warn('Streak read error:', err);
    return { count: 0, activeToday: false };
  }
}

export function recordTaskCompletion() {
  try {
    const today = getTodayDateStr();
    const yesterday = getYesterdayDateStr();
    const { count, activeToday } = getStreak();

    // If already active today, no need to increment again
    if (activeToday) {
      return count;
    }

    const lastDate = localStorage.getItem(LAST_DATE_KEY) || '';
    let newCount = 1;

    if (lastDate === yesterday) {
      newCount = count + 1;
    }

    localStorage.setItem(STREAK_COUNT_KEY, String(newCount));
    localStorage.setItem(LAST_DATE_KEY, today);
    return newCount;
  } catch (err) {
    console.warn('Streak record error:', err);
    return 1;
  }
}
