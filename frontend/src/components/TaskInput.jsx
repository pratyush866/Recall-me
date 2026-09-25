import React, { useState } from 'react';
import { Plus, Loader2, Sparkles, CornerDownLeft, Tag, Flag, Mic, MicOff, Calendar as CalendarIcon, Clock, Bell, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateString, getTomorrowDateString, formatFriendlyDate, formatTime12Hour } from '../utils/dateUtils';
import { parseNaturalLanguageTask } from '../utils/nlpTaskParser';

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

  // Live NLP parsing
  const nlpResult = React.useMemo(() => parseNaturalLanguageTask(taskText), [taskText]);

  const categories = ['Work', 'Personal', 'Study', 'Project', 'Health', 'Finance'];
  const priorities = [
    { label: 'High', color: 'text-rose-500 bg-rose-500/10 border-rose-500/30' },
    { label: 'Medium', color: 'text-amber-500 bg-amber-500/10 border-amber-500/30' },
    { label: 'Low', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30' },
  ];

  // Quick preset helper for time
  const setQuickTime = (minutesFromNow, targetHour, forceTomorrow = false) => {
    const now = new Date();
    if (minutesFromNow !== undefined) {
      now.setMinutes(now.getMinutes() + minutesFromNow);
      setDueDate(getLocalDateString(now));
    } else if (targetHour !== undefined) {
      if (forceTomorrow || now.getHours() >= targetHour) {
        setDueDate(getTomorrowDateString());
      } else {
        setDueDate(getLocalDateString());
      }
      now.setHours(targetHour, 0, 0, 0);
    }
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setAlarmTime(`${hh}:${mm}`);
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
          const newText = taskText ? `${taskText} ${transcript}` : transcript;
          setTaskText(newText);
          setShowOptions(true);

          // Auto-apply Smart NLP detected parameters
          const parsed = parseNaturalLanguageTask(newText);
          if (parsed.dueDate) setDueDate(parsed.dueDate);
          if (parsed.alarmTime) setAlarmTime(parsed.alarmTime);
          if (parsed.priority) setPriority(parsed.priority);
          if (parsed.category) setCategory(parsed.category);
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

    const effectiveTask = nlpResult.hasDetections && nlpResult.cleanTitle ? nlpResult.cleanTitle : trimmed;
    const effectiveDueDate = dueDate || nlpResult.dueDate || (alarmTime || nlpResult.alarmTime ? getLocalDateString() : undefined);
    const effectiveAlarmTime = alarmTime || nlpResult.alarmTime || undefined;
    const effectivePriority = priority !== 'Medium' ? priority : (nlpResult.priority || priority);
    const effectiveCategory = category !== 'Work' ? category : (nlpResult.category || category);

    setError('');
    setSubmitting(true);
    try {
      await onAddTask({
        task: effectiveTask,
        priority: effectivePriority,
        category: effectiveCategory,
        due_date: effectiveDueDate,
        alarm_time: effectiveAlarmTime,
        alarm_date: effectiveAlarmTime ? effectiveDueDate : undefined,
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
              placeholder={isListening ? '🎙️ Listening... Bolna shuru karein!' : 'Type or speak naturally (e.g. "Kal shaam 5 baje physics assignment urgent")'}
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

          {/* ── Live Smart NLP Auto-Detect Pill ──────────────────────────── */}
          <AnimatePresence>
            {nlpResult.hasDetections && taskText.trim().length >= 3 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 px-1"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-black text-indigo-600 dark:text-cyan-400">
                    <Sparkles className="w-3 h-3 animate-spin" />
                    <span>Magic Detected:</span>
                  </span>
                  {nlpResult.detectedChips.map((chip, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-bold text-indigo-900 dark:text-cyan-200 shadow-xs"
                    >
                      <span>{chip.icon}</span>
                      <span>{chip.label}</span>
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (nlpResult.dueDate) setDueDate(nlpResult.dueDate);
                    if (nlpResult.alarmTime) setAlarmTime(nlpResult.alarmTime);
                    if (nlpResult.priority) setPriority(nlpResult.priority);
                    if (nlpResult.category) setCategory(nlpResult.category);
                    if (nlpResult.cleanTitle) setTaskText(nlpResult.cleanTitle);
                    setShowOptions(true);
                  }}
                  className="text-[11px] font-extrabold text-violet-600 dark:text-cyan-400 hover:underline cursor-pointer ml-auto"
                >
                  Apply & Clean Title ✨
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Active Alarm & Date indicator pill */}
          {(alarmTime || dueDate) && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 mt-2 px-3 py-1.5 bg-gradient-to-r from-violet-500/15 via-indigo-500/15 to-cyan-500/15 border border-indigo-500/30 dark:border-cyan-500/30 rounded-xl text-xs font-bold text-indigo-700 dark:text-cyan-300 shadow-sm"
            >
              <Bell className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400 animate-bounce shrink-0" />
              <span>
                ⏰ अलार्म तय: {dueDate ? formatFriendlyDate(dueDate) : 'Today'} {alarmTime ? `को ${formatTime12Hour(alarmTime)} बजे` : ''} (घंटी बजेगी)
              </span>
              <button
                type="button"
                onClick={() => {
                  setAlarmTime('');
                  setDueDate('');
                }}
                className="ml-auto p-1 hover:bg-rose-500/20 text-rose-500 rounded-md transition-colors cursor-pointer flex items-center gap-0.5 text-[11px]"
                title="अलार्म हटाएं"
              >
                <X className="w-3 h-3" />
                <span className="hidden sm:inline">हटाएं</span>
              </button>
            </motion.div>
          )}

          {/* Expandable Inline Options (Date, Category & Priority) */}
          <AnimatePresence>
            {showOptions && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden pt-2.5 mt-2 border-t border-slate-200/60 dark:border-slate-800/80 space-y-2.5 px-1"
              >
                {/* Unified Date & Time Scheduler Box */}
                <div className="rounded-2xl border border-indigo-500/30 dark:border-cyan-500/30 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-cyan-500/10 p-3 sm:p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-indigo-600 dark:bg-cyan-500 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                        📅 तारीख (Date) और ⏰ समय (Exact Time) चुनें
                      </span>
                    </div>
                    {(dueDate || alarmTime) && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                        ✓ अलार्म ऑन है
                      </span>
                    )}
                  </div>

                  {/* 1. Date Row */}
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1 shrink-0">
                      <CalendarIcon className="w-3.5 h-3.5 text-indigo-500" /> तारीख (Date):
                    </span>
                    <button
                      type="button"
                      onClick={() => setDueDate(getLocalDateString())}
                      className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                        dueDate === getLocalDateString()
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      आज (Today)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDueDate(getTomorrowDateString())}
                      className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                        dueDate === getTomorrowDateString()
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      कल (Tomorrow)
                    </button>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
                    />
                    {dueDate && (
                      <button
                        type="button"
                        onClick={() => setDueDate('')}
                        title="Clear date"
                        className="text-[11px] px-2 py-0.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer font-bold"
                      >
                        ✕ Clear Date
                      </button>
                    )}
                  </div>

                  {/* 2. Exact Alarm Time Row */}
                  <div className="flex items-center gap-2 flex-wrap text-xs pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-cyan-500" /> अलार्म टाइम (Time):
                    </span>
                    <input
                      type="time"
                      value={alarmTime}
                      onChange={(e) => {
                        setAlarmTime(e.target.value);
                        if (e.target.value && !dueDate) {
                          setDueDate(getLocalDateString());
                        }
                      }}
                      className="text-xs px-3 py-1 rounded-lg border border-indigo-500/50 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-extrabold focus:outline-none focus:ring-2 focus:ring-cyan-400/50 cursor-pointer shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setQuickTime(15)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                    >
                      +15m
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime(60)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                    >
                      +1h
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime(undefined, 20)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                    >
                      आज रात 8 बजे
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime(undefined, 9, true)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                    >
                      कल सुबह 9 बजे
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

                  {/* 3. Live Confirmation Preview */}
                  {(dueDate || alarmTime) && (
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-slate-900/70 px-3 py-1.5 rounded-xl border border-indigo-500/20 dark:border-cyan-500/20 flex items-center gap-2">
                      <Bell className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400 shrink-0 animate-bounce" />
                      <span>
                        🔔 <strong>अलार्म तय:</strong> {dueDate ? formatFriendlyDate(dueDate) : 'Today'} {alarmTime ? `को ठीक ${formatTime12Hour(alarmTime)} पर घंटी बजेगी!` : '(तारीख तय है)'}
                      </span>
                    </div>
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
