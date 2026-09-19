import React from 'react';
import { ListTodo, CheckCircle2, Clock, Zap, Trophy, Bell, Flame } from 'lucide-react';
import { motion } from 'framer-motion';

export default function StatsBar({ tasks }) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const alarmsCount = tasks.filter((t) => t.alarm_time && !t.completed).length;
  const progressPercent = total === 0 ? 0 : Math.round((completed / total) * 100);

  const statusFeedback = () => {
    if (total === 0) return 'Add your first task to get started!';
    if (progressPercent === 100) return 'Incredible! All tasks completed 🏆';
    if (progressPercent >= 75) return 'Almost there! You are crushing it 🔥';
    if (progressPercent >= 50) return 'Halfway through! Keep the momentum 💪';
    if (progressPercent > 0) return 'Great progress! Stay focused ✨';
    return 'Ready to achieve great things today 🎯';
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xl shadow-slate-200/50 dark:shadow-black/50 transition-all"
    >
      {/* Ambient background glow inside card */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/10 dark:bg-indigo-500/15 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-cyan-500/10 dark:bg-cyan-500/15 rounded-full blur-2xl pointer-events-none" />

      {/* Grid of 4 Stat Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-4 relative z-10">
        {/* Total Tasks */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-white/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 transition-all shadow-sm hover:border-indigo-500/30 dark:hover:border-indigo-500/30"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <ListTodo className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 leading-none mb-1">
              {total}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide">
              Total
            </div>
          </div>
        </motion.div>

        {/* Done Tasks */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-white/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 transition-all shadow-sm hover:border-emerald-500/30 dark:hover:border-emerald-500/30"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 leading-none mb-1">
              {completed}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide">
              Done
            </div>
          </div>
        </motion.div>

        {/* Pending Tasks */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-white/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 transition-all shadow-sm hover:border-amber-500/30 dark:hover:border-amber-500/30"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 leading-none mb-1">
              {pending}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide">
              Pending
            </div>
          </div>
        </motion.div>

        {/* Alarms Active */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-white/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 transition-all shadow-sm hover:border-rose-500/30 dark:hover:border-rose-500/30"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <Bell className={`w-5 h-5 ${alarmsCount > 0 ? 'animate-bounce' : ''}`} />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 leading-none mb-1">
              {alarmsCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide">
              Alarms
            </div>
          </div>
        </motion.div>
      </div>

      {/* Progress Bar & Status Feed */}
      <div className="relative z-10 pt-1">
        <div className="flex justify-between items-center text-xs font-semibold mb-2">
          <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
            {progressPercent === 100 ? (
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
            ) : (
              <Zap className="w-4 h-4 text-indigo-500 dark:text-cyan-400 shrink-0 animate-pulse" />
            )}
            <span className="truncate font-medium">{statusFeedback()}</span>
          </span>
          <span className="text-slate-900 dark:text-white font-extrabold bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 rounded-lg text-xs shrink-0 ml-2">
            {progressPercent}%
          </span>
        </div>

        {/* Outer track */}
        <div className="w-full h-3 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-800/80 relative">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-400 rounded-full relative overflow-hidden shadow-sm"
          >
            {/* Shimmer animation */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
