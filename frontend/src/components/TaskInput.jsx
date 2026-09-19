import React, { useState } from 'react';
import { Plus, Loader2, Sparkles, CornerDownLeft, Tag, Flag, Mic, MicOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TaskInput({ onAddTask, loading }) {
  const [taskText, setTaskText] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Work');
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

    setError('');
    setSubmitting(true);
    try {
      await onAddTask({
        task: trimmed,
        priority,
        category,
      });
      setTaskText('');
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

          {/* Expandable Inline Options (Category & Priority) */}
          <AnimatePresence>
            {showOptions && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden pt-2.5 mt-2 border-t border-slate-200/60 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 px-2"
              >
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
