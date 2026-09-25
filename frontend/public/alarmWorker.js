/**
 * alarmWorker.js
 * High-precision background Web Worker for Personal Work.
 * 
 * Bypasses Chrome & Edge background tab throttling so that alarms,
 * reminders, and voice notifications trigger on time even when the
 * window is minimized, hidden, or running in the desktop background.
 */

let timerId = null;

self.onmessage = function (event) {
  const data = event.data || {};
  
  if (data.action === 'START') {
    if (timerId) clearInterval(timerId);
    const intervalMs = data.interval || 2000;
    
    timerId = setInterval(() => {
      self.postMessage({
        type: 'TICK',
        timestamp: Date.now(),
      });
    }, intervalMs);

    self.postMessage({
      type: 'STARTED',
      interval: intervalMs,
    });
  } else if (data.action === 'STOP') {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    self.postMessage({
      type: 'STOPPED',
    });
  }
};
