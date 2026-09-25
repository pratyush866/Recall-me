import React, { useState } from 'react';
import {
  X,
  Calendar,
  Save,
  Loader2,
  CheckSquare,
  Bell,
  BellOff,
  Clock,
  Sparkles,
  Flag,
  Tag,
  Volume2,
  Mic,
  MicOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { playAlarmSound } from '../utils/alarmEngine';
import { getLocalDateString, getTomorrowDateString, formatFriendlyDate, formatTime12Hour } from '../utils/dateUtils';
import { parseNaturalLanguageTask } from '../utils/nlpTaskParser';

export default function CreateTaskModal({ isOpen, onClose, onAddTask, initialDueDate = '' }) {
  const [taskText, setTaskText] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Work');
  const [dueDate, setDueDate] = useState('');

  // Alarm states
  const [hasAlarm, setHasAlarm] = useState(false);
  const [alarmTime, setAlarmTime] = useState('');
  const [alarmDate, setAlarmDate] = useState('');
  const [soundTested, setSoundTested] = useState(false);

  React.useEffect(() => {
    if (isOpen && initialDueDate) {
      setDueDate(initialDueDate);
      setAlarmDate(initialDueDate);
    }
  }, [isOpen, initialDueDate]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);

  // Live NLP parsing
  const nlpResult = React.useMemo(() => parseNaturalLanguageTask(taskText), [taskText]);

  // Speech Recognition (Voice Dictation)
  const speechSupported = typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);

  const toggleListening = () => {
    if (!speechSupported) {
      setError('Voice dictation is supported in Chrome, Edge, and Safari.');
      return;
    }
    if (isListening) {
      setIsListening(false);
      return;
    }
    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = 'hi-IN';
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
          const parsed = parseNaturalLanguageTask(newText);
          if (parsed.dueDate) {
            setDueDate(parsed.dueDate);
            setAlarmDate(parsed.dueDate);
          }
          if (parsed.alarmTime) {
            setAlarmTime(parsed.alarmTime);
            setHasAlarm(true);
          }
          if (parsed.priority) setPriority(parsed.priority);
          if (parsed.category) setCategory(parsed.category);
        }
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const categories = ['Work', 'Personal', 'Study', 'Project', 'Health', 'Finance'];
  const priorities = [
    { label: 'Low', color: 'border-emerald-500 text-emerald-500 bg-emerald-500/10' },
    { label: 'Medium', color: 'border-amber-500 text-amber-500 bg-amber-500/10' },
    { label: 'High', color: 'border-rose-500 text-rose-500 bg-rose-500/10' },
  ];

  // Quick preset helper
  const setQuickAlarm = (minutesFromNow, targetHour, forceTomorrow = false) => {
    setHasAlarm(true);
    const now = new Date();
    if (minutesFromNow !== undefined) {
      now.setMinutes(now.getMinutes() + minutesFromNow);
    } else if (targetHour !== undefined) {
      if (forceTomorrow || now.getHours() >= targetHour) {
        now.setDate(now.getDate() + 1); // tomorrow
      }
      now.setHours(targetHour, 0, 0, 0);
    }
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    setAlarmTime(`${hh}:${mm}`);
    setAlarmDate(getLocalDateString(now));
  };

  const handleTestSound = () => {
    playAlarmSound();
    setSoundTested(true);
    setTimeout(() => setSoundTested(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = taskText.trim();
    if (!trimmed) {
      setError('Please enter a task title');
      return;
    }

    if (hasAlarm && !alarmTime) {
      setError('Please pick an alarm time or disable the alarm toggle');
      return;
    }

    const effectiveTask = nlpResult.hasDetections && nlpResult.cleanTitle ? nlpResult.cleanTitle : trimmed;
    const effectiveDueDate = dueDate || nlpResult.dueDate || (alarmTime || nlpResult.alarmTime ? getLocalDateString() : undefined);
    const effectiveAlarmTime = (hasAlarm && alarmTime) || nlpResult.alarmTime || undefined;
    const effectiveAlarmDate = effectiveAlarmTime ? (alarmDate || effectiveDueDate || getLocalDateString()) : undefined;
    const effectivePriority = priority !== 'Medium' ? priority : (nlpResult.priority || priority);
    const effectiveCategory = category !== 'Work' ? category : (nlpResult.category || category);

    setError('');
    setSubmitting(true);
    try {
      await onAddTask({
        task: effectiveTask,
        description: description.trim() || undefined,
        priority: effectivePriority,
        category: effectiveCategory,
        due_date: effectiveDueDate,
        alarm_time: effectiveAlarmTime,
        alarm_date: effectiveAlarmDate,
      });
      // Reset form
      setTaskText('');
      setDescription('');
      setPriority('Medium');
      setCategory('Work');
      setDueDate('');
      setHasAlarm(false);
      setAlarmTime('');
      setAlarmDate('');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-md transition-opacity"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-black/60 z-10 my-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                Create New Task
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            {/* Task Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                <span>Task Title <span className="text-rose-500">*</span></span>
                <span className="text-[10px] text-slate-400 font-normal lowercase">Hinglish / English voice & text</span>
              </label>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={taskText}
                  onChange={(e) => setTaskText(e.target.value)}
                  placeholder={isListening ? '🎙️ Listening... Bolna shuru karein!' : 'e.g. "Kal shaam 5 baje physics assignment urgent"'}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-cyan-400 focus:ring-2 focus:ring-indigo-500/20 pl-3.5 pr-11 py-2.5 rounded-xl text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-all"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={toggleListening}
                  title="Speak in Hindi/English (Bol kar likhein)"
                  className={`absolute right-2 p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isListening ? 'bg-rose-500 text-white animate-pulse' : 'text-slate-400 hover:text-indigo-600 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              </div>

              {/* Live NLP Detection Chips */}
              <AnimatePresence>
                {nlpResult.hasDetections && taskText.trim().length >= 3 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-indigo-600 dark:text-cyan-400">
                        <Sparkles className="w-3 h-3 animate-spin" />
                        <span>Detected:</span>
                      </span>
                      {nlpResult.detectedChips.map((chip, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-500/30 text-[10px] font-bold text-indigo-900 dark:text-cyan-200"
                        >
                          <span>{chip.icon}</span>
                          <span>{chip.label}</span>
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (nlpResult.dueDate) {
                          setDueDate(nlpResult.dueDate);
                          setAlarmDate(nlpResult.dueDate);
                        }
                        if (nlpResult.alarmTime) {
                          setAlarmTime(nlpResult.alarmTime);
                          setHasAlarm(true);
                        }
                        if (nlpResult.priority) setPriority(nlpResult.priority);
                        if (nlpResult.category) setCategory(nlpResult.category);
                        if (nlpResult.cleanTitle) setTaskText(nlpResult.cleanTitle);
                      }}
                      className="text-[10px] font-extrabold text-violet-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      Apply & Clean ✨
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Description Notes */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Description / Notes
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add extra details, checklist notes, or links..."
                rows={2}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-cyan-400 focus:ring-2 focus:ring-indigo-500/20 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-all resize-none"
              />
            </div>

            {/* Priority & Due Date Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Priority */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Priority
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {priorities.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setPriority(p.label)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        priority === p.label
                          ? p.color + ' shadow-sm ring-1'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Due Date */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Due Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      setAlarmDate(e.target.value);
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-cyan-400 pl-9 pr-3 py-2 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Category Grid */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                      category === c
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Smart Alarm & Reminder Section */}
            <div className="rounded-2xl border border-indigo-500/30 dark:border-cyan-500/30 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 p-3.5 sm:p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                    hasAlarm ? 'bg-rose-500 text-white animate-bounce' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}>
                    {hasAlarm ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  </div>
                  <div>
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                      ⏰ Sound Alarm & Reminder
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      Plays audio chime + desktop notification
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTestSound}
                    title="Test chime"
                    className="p-1.5 text-xs text-indigo-500 hover:text-indigo-600 dark:text-cyan-400 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{soundTested ? 'Playing' : 'Test'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHasAlarm(!hasAlarm)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                      hasAlarm ? 'bg-indigo-600 dark:bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <motion.div
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className={`bg-white w-4 h-4 rounded-full shadow-md ${hasAlarm ? 'ml-auto' : 'ml-0'}`}
                    />
                  </button>
                </div>
              </div>

              {/* Alarm Inputs & Quick Presets */}
              <AnimatePresence>
                {hasAlarm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pt-3 mt-3 border-t border-indigo-500/20 space-y-2.5 overflow-hidden"
                  >
                    {/* Quick Presets */}
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1 self-center mr-1">
                        Quick:
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuickAlarm(15)}
                        className="text-[11px] px-2.5 py-1 rounded-lg font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        +15 Min
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickAlarm(60)}
                        className="text-[11px] px-2.5 py-1 rounded-lg font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        +1 Hour
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickAlarm(undefined, 20)}
                        className="text-[11px] px-2.5 py-1 rounded-lg font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Tonight 8 PM
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickAlarm(undefined, 9, true)}
                        className="text-[11px] px-2.5 py-1 rounded-lg font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Tomorrow 9 AM
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          Alarm Time <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="time"
                            value={alarmTime}
                            onChange={(e) => {
                              setAlarmTime(e.target.value);
                              if (e.target.value && !alarmDate) {
                                setAlarmDate(dueDate || getLocalDateString());
                              }
                            }}
                            required={hasAlarm}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 pl-8 pr-2 py-1.5 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          Alarm Date
                        </label>
                        <div className="relative">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="date"
                            value={alarmDate}
                            onChange={(e) => {
                              setAlarmDate(e.target.value);
                              setDueDate(e.target.value);
                            }}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 pl-8 pr-2 py-1.5 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Live Confirmation Preview in Modal */}
                    {(alarmDate || alarmTime) && (
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-slate-900/70 px-3 py-1.5 rounded-xl border border-indigo-500/20 dark:border-cyan-500/20 flex items-center gap-2">
                        <Bell className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400 shrink-0 animate-bounce" />
                        <span>
                          🔔 <strong>अलार्म तय:</strong> {alarmDate ? formatFriendlyDate(alarmDate) : 'Today'} {alarmTime ? `को ठीक ${formatTime12Hour(alarmTime)} पर घंटी बजेगी!` : '(तारीख तय है)'}
                        </span>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Error message */}
            {error && (
              <p className="text-xs font-bold text-rose-500 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2 rounded-xl">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <motion.button
                type="submit"
                disabled={submitting || !taskText.trim()}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-600/30 transition-all cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Create Task</span>
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
