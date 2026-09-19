import React, { useState } from 'react';
import { Plus, Loader2, Sparkles, CornerDownLeft, Tag, Flag, Mic, MicOff, Calendar as CalendarIcon, Clock, Bell, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TaskInput({ onAddTask, loading }) {
  const [taskText, setTaskText] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Work');
  const [dueDate, setDueDate] = useState('');
  const [alarmTime, setAlarmTime] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState('');

  const categories = ['Work', 'Personal', 'Study', 'Project', 'Health', 'Finance'];
  const priorities = [
    { label: 'High', color: 'text-rose-500 bg-rose-500/10 border-rose-500/30' },
    { label: 'Medium', color: 'text-amber-500 bg-amber-500/10 border-amber-500/30' },
    { label: 'Low', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30' },
  ];

  // Quick preset helper for time
  const setQuickTime = (minutesFromNow, targetHour) => {
    const now = new Date();
    if (minutesFromNow !== undefined) {
      now.setMinutes(now.getMinutes() + minutesFromNow);
    } else if (targetHour !== undefined) {
      if (now.getHours() >= targetHour && !dueDate) {
        const tmrw = new Date();
        tmrw.setDate(tmrw.getDate() + 1);
        setDueDate(tmrw.toISOString().split('T')[0]);
      }
      now.setHours(targetHour, 0, 0, 0);
    }
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setAlarmTime(`${hh}:${mm}`);
    if (!dueDate) {
      setDueDate(new Date().toISOString().split('T')[0]);
    }
    setShowOptions(true);
  };

  // Speech Recognition (Bol kar likhna)
  const speechSupported = typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);

  const toggleListening = () => {
    if (!speechSupported) {
      setError('Voice input is supported in Chrome, Edge, and Safari.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = 'hi-IN'; // Recognizes Hindi, Hinglish, & English
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setError('');
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setTaskText((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setShowOptions(true);
        }
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.warn('Speech error:', err);
      setIsListening(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = taskText.trim();
    if (!trimmed) {
      setError('Please enter a task description');
      return;
    }

    const targetDate = dueDate || (alarmTime ? new Date().toISOString().split('T')[0] : undefined);

    setError('');
    setSubmitting(true);
    try {
      await onAddTask({
        task: trimmed,
        priority,
        category,
        due_date: targetDate,
        alarm_time: alarmTime || undefined,
        alarm_date: alarmTime ? targetDate : undefined,
      });
      setTaskText('');
      setDueDate('');
      setAlarmTime('');
      setShowOptions(false);
    } catch (err) {
      setError(err.message || 'Failed to add task');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-10">
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative group"
      >
        {/* Animated Multi-Color Glow on Focus */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-400 rounded-3xl blur-md opacity-25 dark:opacity-40 group-focus-within:opacity-85 dark:group-focus-within:opacity-90 transition duration-500 -z-10" />

        <div className="bg-white/90 dark:bg-slate-900/80 backdrop-blur-2xl border border-slate-200/90 dark:border-white/10 rounded-2xl sm:rounded-3xl p-2 sm:p-2.5 transition-all shadow-xl shadow-slate-200/40 dark:shadow-black/60">
          <div className="flex items-center gap-2">
            {/* Left Sparkles */}
            <div className="pl-2 sm:pl-3 text-slate-400 dark:text-slate-500 group-focus-within:text-indigo-600 dark:group-focus-within:text-cyan-400 transition-colors shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>

            {/* Input Field */}
            <input
              type="text"
              value={taskText}
              onFocus={() => setShowOptions(true)}
              onChange={(e) => {
                setTaskText(e.target.value);
                if (error) setError('');
                if (!showOptions && e.target.value) setShowOptions(true);
              }}
              placeholder={isListening ? '🎙️ Listening... Bolna shuru karein!' : 'What do you want to accomplish next?'}
              className="flex-1 bg-transparent px-2 py-2 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium focus:outline-none"
              disabled={submitting || loading}
            />

            {/* Calendar / Date Button */}
            <motion.button
              type="button"
              id="input-date-btn"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setShowOptions((prev) => !prev)}
              title={dueDate ? `Scheduled for: ${dueDate}` : 'Select target date for this task'}
              className={`p-2.5 rounded-xl transition-all cursor-pointer shrink-0 border ${
                dueDate
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30 ring-1 ring-cyan-400/50'
                  : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-400 border-slate-200 dark:border-slate-700/80'
              }`}
            >
              <CalendarIcon className="w-4 h-4" />
            </motion.button>

            {/* Time / Alarm Quick Button */}
            <motion.button
              type="button"
              id="input-time-btn"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setShowOptions((prev) => !prev)}
              title={alarmTime ? `Alarm time set: ${alarmTime}` : 'Set alarm time for this task'}
              className={`p-2.5 rounded-xl transition-all cursor-pointer shrink-0 border ${
                alarmTime
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-transparent shadow-md shadow-indigo-600/30 ring-1 ring-cyan-400/50'
                  : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-400 border-slate-200 dark:border-slate-700/80'
              }`}
            >
              <Clock className="w-4 h-4" />
            </motion.button>

            {/* Microphone Voice Button (Bol kar likhna) */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={toggleListening}
              title={isListening ? 'Stop listening' : 'Speak to add task (Hindi / English)'}
              className={`p-2.5 rounded-xl transition-all cursor-pointer shrink-0 border ${
                isListening
                  ? 'bg-rose-500 text-white border-rose-600 shadow-lg shadow-rose-500/50 animate-pulse'
                  : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-400 border-slate-200 dark:border-slate-700/80'
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4 animate-bounce" />
              ) : (
                <Mic className="w-4 h-4 text-indigo-500 dark:text-cyan-400" />
              )}
            </motion.button>

            {/* Enter Hint Pill */}
            {taskText.trim() && (
              <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-500 dark:text-slate-400 font-mono font-bold">
                <span>Enter</span>
                <CornerDownLeft className="w-3 h-3" />
              </span>
            )}

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={submitting || loading || !taskText.trim()}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 disabled:opacity-40 disabled:pointer-events-none text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/30 transition-all cursor-pointer shrink-0"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">Adding...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-cyan-200" />
                  <span>Add</span>
                </>
              )}
            </motion.button>
          </div>

          {/* Expandable Inline Options (Date, Category & Priority) */}
          <AnimatePresence>
            {showOptions && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden pt-2.5 mt-2 border-t border-slate-200/60 dark:border-slate-800/80 space-y-2 px-1"
              >
                {/* 1. Date Selector Row */}
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1 mr-1">
                    <CalendarIcon className="w-3 h-3 text-indigo-500" /> Target Date:
                  </span>
                  <button
                    type="button"
                    onClick={() => setDueDate(new Date().toISOString().split('T')[0])}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                      dueDate === new Date().toISOString().split('T')[0]
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const tmrw = new Date();
                      tmrw.setDate(tmrw.getDate() + 1);
                      setDueDate(tmrw.toISOString().split('T')[0]);
                    }}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                      (() => {
                        const tmrw = new Date();
                        tmrw.setDate(tmrw.getDate() + 1);
                        return dueDate === tmrw.toISOString().split('T')[0];
                      })()
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Tomorrow
                  </button>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="text-[11px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 font-medium cursor-pointer"
                  />
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => setDueDate('')}
                      title="Clear date"
                      className="text-[11px] px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer flex items-center gap-1 font-bold"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                {/* 2. Alarm Time Selector Row */}
                <div className="flex items-center gap-2 flex-wrap text-xs pt-1.5 border-t border-slate-100 dark:border-slate-800/40">
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1 mr-1">
                    <Clock className="w-3 h-3 text-cyan-500" /> Alarm Time:
                  </span>
                  <input
                    type="time"
                    value={alarmTime}
                    onChange={(e) => {
                      setAlarmTime(e.target.value);
                      if (e.target.value && !dueDate) {
                        setDueDate(new Date().toISOString().split('T')[0]);
                      }
                    }}
                    className="text-[11px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-cyan-500 font-medium cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setQuickTime(15)}
                    className="text-[11px] px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    +15m
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(60)}
                    className="text-[11px] px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    +1h
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(undefined, 20)}
                    className="text-[11px] px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    Tonight 8 PM
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(undefined, 9)}
                    className="text-[11px] px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    Tomorrow 9 AM
                  </button>
                  {alarmTime && (
                    <button
                      type="button"
                      onClick={() => setAlarmTime('')}
                      title="Clear alarm time"
                      className="text-[11px] px-2 py-0.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer flex items-center gap-1 font-bold ml-auto sm:ml-0"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear Time</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/40">
                  {/* Priority Selector */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1 mr-1">
                      <Flag className="w-3 h-3" /> Priority:
                    </span>
                    {priorities.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setPriority(p.label)}
                        className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                          priority === p.label
                            ? p.color + ' ring-1 ring-offset-1 dark:ring-offset-slate-900'
                            : 'text-slate-500 dark:text-slate-400 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {/* Category Selector */}
                  <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1 mr-1">
                      <Tag className="w-3 h-3" />
                    </span>
                    {categories.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                          category === c
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.form>

      {/* Inline validation error message */}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute -bottom-6 left-3 text-xs font-semibold text-rose-500 dark:text-rose-400"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
