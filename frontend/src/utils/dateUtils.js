/**
 * dateUtils.js
 * Reliable local-time date formatting and helpers for Personal Work (Recall-me).
 * Avoids UTC offset bugs caused by `toISOString().split('T')[0]`.
 */

export function getLocalDateString(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTomorrowDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getLocalDateString(d);
}

export function getYesterdayDateString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateString(d);
}

export function formatFriendlyDate(dateStr) {
  if (!dateStr) return '';
  const today = getLocalDateString();
  const tomorrow = getTomorrowDateString();
  const yesterday = getYesterdayDateString();

  if (dateStr === today) return 'Today';
  if (dateStr === tomorrow) return 'Tomorrow';
  if (dateStr === yesterday) return 'Yesterday';

  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

export function formatTime12Hour(timeStr) {
  if (!timeStr) return '';
  try {
    const [h, m] = timeStr.trim().slice(0, 5).split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return timeStr;
  }
}
