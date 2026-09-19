import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Settings,
  Volume2,
  Bell,
  Download,
  Upload,
  Flame,
  Check,
  CheckCircle2,
  Smartphone,
  Play,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ALARM_TONES,
  getAlarmTone,
  setAlarmTone,
  playTonePreview,
  requestNotificationPermission,
} from '../utils/alarmEngine';
import { getStreak } from '../utils/streakEngine';
import AppLogo from './AppLogo';

export default function SettingsModal({
  isOpen,
  onClose,
  tasks = [],
  onImportTasks,
  onShowToast,
}) {
  const [selectedTone, setSelectedTone] = useState('chime');
  const [playingTone, setPlayingTone] = useState(null);
  const [notifStatus, setNotifStatus] = useState('default');
  const [streakInfo, setStreakInfo] = useState({ count: 0, activeToday: false });
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      try {
        setSelectedTone(getAlarmTone());
        setStreakInfo(getStreak());
        if ('Notification' in window) {
          setNotifStatus(Notification.permission);
        }
      } catch (e) {
        console.error('Settings init error:', e);
      }
    }
  }, [isOpen]);

  const handlePreview = (toneId) => {
    setPlayingTone(toneId);
    playTonePreview(toneId);
    setTimeout(() => {
      setPlayingTone(null);
    }, 1200);
  };

  const handleSelectTone = (toneId) => {
    setSelectedTone(toneId);
    setAlarmTone(toneId);
    handlePreview(toneId);
    if (onShowToast) onShowToast(`Alarm sound set to ${toneId}! 🎵`);
  };

  const handleRequestNotif = async () => {
    const res = await requestNotificationPermission();
    setNotifStatus(res);
    if (res === 'granted' && onShowToast) {
      onShowToast('Notifications Enabled! 🔔');
    }
  };

  // Export Tasks to JSON file
  const handleExportBackup = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(tasks || [], null, 2));
    const downloadAnchor = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `recall-me-backup-${dateStr}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    if (onShowToast) onShowToast('Backup exported successfully! 📥');
  };

  // Import Tasks from JSON file
  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        if (Array.isArray(imported)) {
          if (onImportTasks) {
            onImportTasks(imported);
          }
          if (onShowToast) onShowToast(`Imported ${imported.length} tasks! 📤`);
          onClose();
        } else {
          alert('Invalid backup file. Must be a list of tasks.');
        }
      } catch (err) {
        alert('Could not parse JSON backup file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-black/60 z-10 my-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <AppLogo size="sm" />
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                    Settings & Preferences
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Recall-me alarm ringtones, habit streak & data backup
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mt-4 max-h-[70vh] overflow-y-auto pr-1">
              {/* 1. Daily Streak Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-rose-500/10 border border-amber-500/25 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center text-xl shadow-md shadow-amber-500/20">
                    <Flame className="w-6 h-6 animate-pulse text-amber-500" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{streakInfo.count} Day Habit Streak</span>
                      {streakInfo.activeToday && (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                          Active Today!
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Complete daily tasks to keep your streak burning 🔥
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. Alarm Sound Ringtone Selector */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Choose Alarm Sound ({ALARM_TONES.length} Tones)</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALARM_TONES.map((tone) => {
                    const isSelected = selectedTone === tone.id;
                    const isPlaying = playingTone === tone.id;
                    return (
                      <div
                        key={tone.id}
                        onClick={() => handleSelectTone(tone.id)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-indigo-500/15 border-indigo-500 dark:border-cyan-400 text-slate-900 dark:text-white shadow-md'
                            : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 font-bold text-xs">
                            <span>{tone.emoji}</span>
                            <span className="truncate">{tone.name}</span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {tone.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePreview(tone.id);
                          }}
                          title="Listen preview"
                          className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isPlaying
                              ? 'bg-emerald-500 text-white animate-bounce'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <Play className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Browser Notification Status */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-indigo-500 dark:text-cyan-400" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Desktop & Mobile Notifications
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Status:{' '}
                      <span className="font-semibold">
                        {notifStatus === 'granted'
                          ? 'Active 🟢'
                          : 'Permission Required 🟡'}
                      </span>
                    </p>
                  </div>
                </div>
                {notifStatus !== 'granted' && (
                  <button
                    type="button"
                    onClick={handleRequestNotif}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 cursor-pointer shadow-sm"
                  >
                    Enable
                  </button>
                )}
              </div>

              {/* 4. Backup & Data Portability */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-2">
                  Data Backup & Restore
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Export */}
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-sm"
                  >
                    <Download className="w-4 h-4 text-indigo-500" />
                    <span>Export (.json)</span>
                  </button>

                  {/* Import */}
                  <button
                    type="button"
                    onClick={handleImportClick}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-sm"
                  >
                    <Upload className="w-4 h-4 text-cyan-400" />
                    <span>Import Backup</span>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".json"
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-bold hover:from-violet-500 hover:to-indigo-500 transition-colors cursor-pointer shadow-md shadow-indigo-600/30"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
