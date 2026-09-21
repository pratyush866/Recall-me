import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Sun, Moon, Sparkles, Bell, Volume2, Calendar, Clock, Smartphone, Settings, Flame, Cloud, Target } from 'lucide-react';
import { motion } from 'framer-motion';
import { playAlarmSound } from '../utils/alarmEngine';
import AppLogo from './AppLogo';

export default function Header({
  onOpenCreateModal,
  onOpenInstallModal,
  onOpenSettings,
  onOpenCalendar,
  onOpenFocus,
  selectedDateFilter,
  streakCount = 0,
  tasksCount,
  completedCount,
  darkMode,
  onToggleTheme,
  isOffline,
  connectionMode = 'offline'
}) {
  const [timeStr, setTimeStr] = useState('');
  const [currentDateStr, setCurrentDateStr] = useState(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(new Date());
  });
  const [soundTested, setSoundTested] = useState(false);

  // Live ticking clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      setCurrentDateStr(
        new Intl.DateTimeFormat('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }).format(now)
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const displayDatePill = useMemo(() => {
    if (!selectedDateFilter) return currentDateStr;
    try {
      const [y, m, d] = selectedDateFilter.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return selectedDateFilter;
    }
  }, [selectedDateFilter, currentDateStr]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Good morning', icon: '☀️' };
    if (hour < 17) return { text: 'Good afternoon', icon: '⚡' };
    if (hour < 21) return { text: 'Good evening', icon: '🌆' };
    return { text: 'Night focus', icon: '🌙' };
  }, [timeStr]);

  const pendingCount = Math.max(0, tasksCount - completedCount);

  const handleTestSound = () => {
    playAlarmSound();
    setSoundTested(true);
    setTimeout(() => setSoundTested(false), 2000);
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200/80 dark:border-slate-800/80 relative z-20"
    >
      {/* Brand & Live Date / Time Bar */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        {/* Bell Logo with small "Personal Work" caption underneath */}
        <div className="flex flex-col items-center shrink-0">
          <AppLogo size="sm" onClick={onOpenSettings} />
          <span className="text-[9px] font-black uppercase tracking-widest bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 bg-clip-text text-transparent mt-1 select-none">
            Personal Work
          </span>
        </div>

        {/* Date and Time Side-by-Side with Live Sync & Streak */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Interactive Calendar Date Picker Trigger */}
          <motion.button
            type="button"
            id="header-calendar-pill"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (onOpenCalendar) onOpenCalendar();
            }}
            title="Click to open calendar, pick a date or view scheduled tasks"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border shrink-0 whitespace-nowrap shadow-sm ${
              selectedDateFilter
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-transparent shadow-md shadow-indigo-600/30 ring-1 ring-cyan-400/50'
                : 'bg-indigo-500/10 dark:bg-cyan-500/10 text-indigo-600 dark:text-cyan-400 border-indigo-500/20 dark:border-cyan-500/20 hover:bg-indigo-500/20 hover:border-indigo-500/40'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
            <span>{displayDatePill}</span>
            <span className="text-[9px] opacity-70">▼</span>
          </motion.button>

          {/* Time right next to Date */}
          {timeStr && (
            <span className="flex items-center gap-1 font-mono text-xs text-indigo-600 dark:text-cyan-400 font-bold bg-indigo-500/10 dark:bg-cyan-500/10 px-3 py-1.5 rounded-xl border border-indigo-500/20 dark:border-cyan-500/20 shrink-0 whitespace-nowrap shadow-sm">
              <Clock className="w-3.5 h-3.5" />
              <span>{timeStr}</span>
            </span>
          )}

          {/* Status Badges */}
          {connectionMode === 'supabase' ? (
            <span
              onClick={onOpenSettings}
              title="Connected to Supabase Cloud Database! (Tap to manage)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-sm cursor-pointer hover:scale-105 transition-transform shrink-0"
            >
              <Cloud className="w-3 h-3 text-emerald-500" />
              <span>Supabase Cloud 🟢</span>
            </span>
          ) : connectionMode === 'server' ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30 shadow-sm shadow-cyan-500/10 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping" />
              <span>Flask Sync</span>
            </span>
          ) : (
            <span
              onClick={onOpenSettings}
              title="Running in local device storage. Tap to connect Supabase!"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 cursor-pointer shrink-0 hover:scale-105 transition-transform"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span>Local Mode</span>
            </span>
          )}

          {streakCount > 0 && (
            <span
              onClick={onOpenSettings}
              title={`${streakCount} day habit streak! Tap for settings`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 cursor-pointer shadow-sm hover:scale-105 transition-transform shrink-0"
            >
              <Flame className="w-3 h-3 text-amber-500 animate-pulse" />
              <span>{streakCount}d</span>
            </span>
          )}
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center flex-wrap sm:flex-nowrap gap-2 shrink-0 self-start md:self-auto">
        {/* Sound Test Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          onClick={handleTestSound}
          title="Test Alarm Sound"
          className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-sm ${
            soundTested
              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40'
              : 'bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-500/40'
          }`}
        >
          <Volume2 className={`w-4 h-4 ${soundTested ? 'text-emerald-500 animate-bounce' : 'text-indigo-500'}`} />
          <span className="hidden md:inline">{soundTested ? 'Playing!' : 'Test Sound'}</span>
        </motion.button>

        {/* Deep Focus Button */}
        {onOpenFocus && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.92 }}
            onClick={onOpenFocus}
            title="Start Deep Focus Mode (Pomodoro + Lofi Beats)"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-violet-500/30 bg-gradient-to-r from-violet-600/15 to-indigo-600/15 text-violet-600 dark:text-violet-300 hover:bg-violet-600/25 transition-all cursor-pointer shadow-sm"
          >
            <Target className="w-4 h-4 text-violet-500 animate-pulse" />
            <span className="hidden sm:inline">Focus 🎯</span>
          </motion.button>
        )}

        {/* Install on Phone / PC Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          onClick={onOpenInstallModal}
          title="Install App on Phone or PC"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-indigo-500/30 bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-cyan-400 hover:bg-indigo-500/20 dark:hover:bg-indigo-500/30 transition-all cursor-pointer shadow-sm"
        >
          <Smartphone className="w-4 h-4 text-indigo-500 dark:text-cyan-400 animate-pulse" />
          <span className="hidden sm:inline">Install App</span>
        </motion.button>

        {/* Theme Toggle Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          onClick={onToggleTheme}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-400 shadow-sm transition-all cursor-pointer hover:border-indigo-500/40"
        >
          {darkMode ? (
            <Sun className="w-4 h-4 text-amber-400 fill-amber-400/30" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600 fill-indigo-600/30" />
          )}
        </motion.button>

        {/* Settings Button */}
        <motion.button
          id="header-settings-btn"
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenSettings();
          }}
          title="Settings, Sound Tones & Data"
          className="flex items-center gap-1.5 p-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-400 hover:border-indigo-500/50 shadow-sm transition-all cursor-pointer"
        >
          <Settings className="w-4 h-4" />
          <span className="hidden lg:inline text-xs font-bold">Settings</span>
        </motion.button>

        {/* Create Task Button (High-End Vibrant Gradient CTA) */}
        <motion.button
          type="button"
          onClick={onOpenCreateModal}
          whileHover={{ scale: 1.03, boxShadow: '0 0 20px rgba(99, 102, 241, 0.4)' }}
          whileTap={{ scale: 0.96 }}
          className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 text-cyan-200" />
          <span>New Task</span>
        </motion.button>
      </div>
    </motion.header>
  );
}
