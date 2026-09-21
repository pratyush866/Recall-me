import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  Target,
  Coffee,
  Brain,
  ChevronDown,
  Flame,
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  AMBIENT_SOUNDS,
  playAmbientSound,
  stopAmbientSound,
  setAmbientVolume,
  getAmbientVolume,
} from '../utils/ambientSoundEngine';
import { playTonePreview } from '../utils/alarmEngine';

const MOTIVATIONAL_QUOTES = [
  'Focus is a muscle. The more you practice, the easier it gets.',
  'Small daily efforts lead to massive long-term success.',
  'Do not look at the whole mountain; just take this single 25-minute step.',
  'Deep work today creates freedom tomorrow.',
  'Your future self will thank you for this focused session.',
  'Discipline is choosing between what you want now and what you want most.',
];

const TIMER_PRESETS = [
  { label: '25m Pomodoro', minutes: 25, type: 'focus' },
  { label: '15m Quick Sprint', minutes: 15, type: 'focus' },
  { label: '45m Deep Study', minutes: 45, type: 'focus' },
  { label: '5m Short Break', minutes: 5, type: 'break' },
];

export default function FocusModal({
  isOpen,
  onClose,
  task = null,
  tasks = [],
  onCompleteTask,
  onShowToast,
}) {
  const [selectedTaskId, setSelectedTaskId] = useState(task?.id ?? null);
  const [selectedPreset, setSelectedPreset] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [totalTime, setTotalTime] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [activeSound, setActiveSound] = useState('lofi');
  const [volume, setVolume] = useState(0.6);
  const [isMuted, setIsMuted] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [isTaskDropdownOpen, setIsTaskDropdownOpen] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

  // Sync selected task when modal opens or prop changes
  useEffect(() => {
    if (task) {
      setSelectedTaskId(task.id);
    } else if (tasks.length > 0 && !selectedTaskId) {
      const firstPending = tasks.find((t) => !t.completed);
      if (firstPending) setSelectedTaskId(firstPending.id);
    }
  }, [task, tasks]);

  // Current active target task object
  const activeTask = useMemo(() => {
    return tasks.find((t) => t.id === selectedTaskId) || task || {
      task: 'General Deep Study & Focus',
      category: 'Focus',
      priority: 'High',
    };
  }, [tasks, selectedTaskId, task]);

  // Rotate quotes every 60 seconds
  useEffect(() => {
    if (!isOpen) return;
    const qInterval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    }, 60000);
    return () => clearInterval(qInterval);
  }, [isOpen]);

  // Pomodoro Countdown Timer
  useEffect(() => {
    let timerId = null;
    if (isOpen && isRunning) {
      timerId = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerId);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [isOpen, isRunning]);

  // Manage ambient sound state on open/close
  useEffect(() => {
    if (isOpen) {
      if (activeSound !== 'none' && !isMuted) {
        playAmbientSound(activeSound);
      }
    } else {
      stopAmbientSound();
      setIsRunning(false);
    }
    return () => {
      stopAmbientSound();
    };
  }, [isOpen]);

  // Dynamic Browser Tab Title
  useEffect(() => {
    if (!isOpen) {
      document.title = 'Personal Work (Recall-me)';
      return;
    }
    const mins = Math.floor(timeLeft / 60);
    const secs = String(timeLeft % 60).padStart(2, '0');
    const symbol = isRunning ? '🎯' : '⏸️';
    document.title = `(${mins}:${secs}) ${symbol} Focus - ${activeTask.task}`;

    return () => {
      document.title = 'Personal Work (Recall-me)';
    };
  }, [isOpen, timeLeft, isRunning, activeTask]);

  // Handle Preset Select
  const handleSelectPreset = (minutes) => {
    setSelectedPreset(minutes);
    const seconds = minutes * 60;
    setTotalTime(seconds);
    setTimeLeft(seconds);
    setIsRunning(false);
  };

  // Sound selection
  const handleSelectSound = (soundId) => {
    setActiveSound(soundId);
    if (soundId === 'none') {
      stopAmbientSound();
    } else {
      setIsMuted(false);
      playAmbientSound(soundId);
    }
  };

  const handleVolumeChange = (newVal) => {
    setVolume(newVal);
    setAmbientVolume(newVal);
    if (newVal > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleToggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      setAmbientVolume(volume || 0.6);
      playAmbientSound(activeSound);
    } else {
      setIsMuted(true);
      setAmbientVolume(0);
    }
  };

  // Timer complete
  const handleTimerComplete = () => {
    setIsRunning(false);
    playTonePreview('melody');
    setSessionsCompleted((prev) => prev + 1);

    // Confetti celebration
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'],
      });
    } catch {}

    if (onShowToast) {
      onShowToast('🎉 Amazing! Focus session completed! Take a quick 5-min breather.', 'success');
    }
  };

  // Complete task from focus modal
  const handleCompleteActiveTask = async () => {
    if (activeTask && onCompleteTask) {
      try {
        confetti({
          particleCount: 150,
          spread: 90,
          origin: { y: 0.5 },
          colors: ['#10b981', '#6366f1', '#ec4899', '#f59e0b'],
        });
      } catch {}

      playTonePreview('melody');
      await onCompleteTask(activeTask.id, activeTask);

      if (onShowToast) {
        onShowToast(`🎯 "${activeTask.task}" completed! +100 Focus XP! 🎉`, 'success');
      }

      // Switch to next available pending task if any
      const remainingTasks = tasks.filter((t) => !t.completed && t.id !== activeTask.id);
      if (remainingTasks.length > 0) {
        setSelectedTaskId(remainingTasks[0].id);
      }
    }
  };

  const handleClose = () => {
    stopAmbientSound();
    setIsRunning(false);
    onClose();
  };

  // Calculate circular progress ring
  const progressPercent = totalTime > 0 ? (totalTime - timeLeft) / totalTime : 0;
  const radius = 110;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progressPercent * circumference;

  const minutesDisplay = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secondsDisplay = String(timeLeft % 60).padStart(2, '0');

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          {/* Deep Focus Backdrop with Ambient Gradient Glow */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/95 backdrop-blur-2xl"
          />

          {/* Glowing Atmospheric Halos */}
          <div className="fixed top-1/4 -left-20 w-80 h-80 bg-violet-600/20 rounded-full blur-[120px] pointer-events-none animate-pulse" />
          <div className="fixed bottom-1/4 -right-20 w-80 h-80 bg-cyan-500/20 rounded-full blur-[120px] pointer-events-none animate-pulse" />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            className="relative w-full max-w-2xl bg-slate-900/90 border border-slate-700/60 rounded-3xl p-5 sm:p-8 shadow-2xl shadow-black/80 flex flex-col items-center z-10 max-h-[92vh] overflow-y-auto"
          >
            {/* Top Navigation Bar */}
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-violet-600/30">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
                    <span>Deep Focus Mode</span>
                    <span className="text-[10px] bg-violet-500/20 text-violet-300 px-2 py-0.5 rounded-full font-bold">
                      Zen Zone 🧘
                    </span>
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {sessionsCompleted > 0 && (
                  <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                    <Flame className="w-3.5 h-3.5 text-amber-400 fill-current animate-pulse" />
                    <span>{sessionsCompleted} Done</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Exit Focus Mode"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Target Task Header Box */}
            <div className="w-full mt-4 bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                  <span>Currently Focusing On:</span>
                  <span className="px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300">
                    {activeTask.category || 'Task'}
                  </span>
                  {activeTask.priority && (
                    <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 font-bold">
                      {activeTask.priority}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
                  {activeTask.task}
                </h3>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                {/* Complete Task Button */}
                <button
                  type="button"
                  onClick={handleCompleteActiveTask}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Done 🎉</span>
                </button>

                {/* Switch Task Dropdown Trigger */}
                {tasks.length > 1 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsTaskDropdownOpen(!isTaskDropdownOpen)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                      title="Switch Task"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>

                    {/* Task Selection Menu */}
                    <AnimatePresence>
                      {isTaskDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          className="absolute right-0 top-full mt-2 w-64 bg-slate-900 border border-slate-700 rounded-2xl p-2 shadow-2xl z-20 max-h-56 overflow-y-auto"
                        >
                          <p className="text-[10px] uppercase font-bold text-slate-400 px-2 py-1">
                            Switch Focus Task:
                          </p>
                          {tasks
                            .filter((t) => !t.completed)
                            .map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setSelectedTaskId(t.id);
                                  setIsTaskDropdownOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-medium truncate transition-colors cursor-pointer ${
                                  t.id === selectedTaskId
                                    ? 'bg-violet-600 text-white font-bold'
                                    : 'text-slate-300 hover:bg-slate-800'
                                }`}
                              >
                                {t.task}
                              </button>
                            ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>

            {/* Circular Pomodoro Timer Display */}
            <div className="relative my-6 flex items-center justify-center">
              <svg className="w-64 h-64 -rotate-90 transform">
                {/* Background Ring */}
                <circle
                  cx="128"
                  cy="128"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-slate-800"
                  fill="transparent"
                />
                {/* Glowing Active Ring */}
                <circle
                  cx="128"
                  cy="128"
                  r={radius}
                  stroke="url(#focusGradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear"
                  fill="transparent"
                />
                <defs>
                  <linearGradient id="focusGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="50%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Time in Center */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl sm:text-6xl font-black text-white tracking-tight font-mono">
                  {minutesDisplay}:{secondsDisplay}
                </span>
                <span className="text-xs font-bold text-violet-400 mt-1 uppercase tracking-widest flex items-center gap-1">
                  {isRunning ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      <span>Focus Session</span>
                    </>
                  ) : (
                    <span>Paused</span>
                  )}
                </span>
              </div>
            </div>

            {/* Timer Presets */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
              {TIMER_PRESETS.map((preset) => {
                const isSelected = selectedPreset === preset.minutes;
                return (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => handleSelectPreset(preset.minutes)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/30'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/60'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Timer Control Buttons */}
            <div className="flex items-center gap-4 mb-6">
              {/* Reset */}
              <button
                type="button"
                onClick={() => {
                  setTimeLeft(totalTime);
                  setIsRunning(false);
                }}
                className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                title="Reset Timer"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              {/* Play / Pause (Big Central Action) */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setIsRunning(!isRunning)}
                className={`w-16 h-16 rounded-3xl flex items-center justify-center text-white shadow-xl cursor-pointer ${
                  isRunning
                    ? 'bg-amber-500 hover:bg-amber-400 shadow-amber-500/30'
                    : 'bg-gradient-to-tr from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 shadow-indigo-600/40'
                }`}
              >
                {isRunning ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current translate-x-0.5" />
                )}
              </motion.button>

              {/* Quick Skip (+5m bonus) */}
              <button
                type="button"
                onClick={() => setTimeLeft((prev) => prev + 5 * 60)}
                className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer text-xs font-bold"
                title="Add 5 Minutes"
              >
                +5m
              </button>
            </div>

            {/* ─── Ambient & Lofi Audio Selector ─────────────────────────────── */}
            <div className="w-full bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Volume2 className="w-4 h-4 text-violet-400" />
                  <span>Ambient Study Beats & Sounds</span>
                </div>

                {/* Volume & Mute Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-slate-300" />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-20 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-violet-500"
                  />
                </div>
              </div>

              {/* Sound Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AMBIENT_SOUNDS.map((snd) => {
                  const isSelected = activeSound === snd.id;
                  return (
                    <button
                      key={snd.id}
                      type="button"
                      onClick={() => handleSelectSound(snd.id)}
                      className={`p-2 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'bg-violet-600/25 border-violet-500 text-white font-bold shadow-sm'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-base">{snd.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs truncate">{snd.name}</p>
                      </div>
                      {isSelected && (
                        <div className="flex items-center gap-0.5">
                          <span className="w-1 h-3 bg-violet-400 rounded-full animate-[bounce_1s_infinite]" />
                          <span className="w-1 h-2 bg-cyan-400 rounded-full animate-[bounce_1.2s_infinite]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Motivational Quote at Bottom */}
            <div className="mt-4 text-center px-4">
              <p className="text-xs text-slate-400 italic">
                "{MOTIVATIONAL_QUOTES[quoteIndex]}"
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
