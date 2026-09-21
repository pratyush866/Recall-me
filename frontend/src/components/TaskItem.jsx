import React, { useState } from 'react';
import {
  Check,
  Edit2,
  Trash2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Loader2,
  Bell,
  AlertTriangle,
  Clock,
  Briefcase,
  User,
  BookOpen,
  Rocket,
  HeartPulse,
  DollarSign,
  Tag,
  Target,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { triggerTaskConfetti } from '../utils/confetti';
import { isAlarmOverdue, playAlarmSound } from '../utils/alarmEngine';
import { formatFriendlyDate } from '../utils/dateUtils';

export default function TaskItem({
  task,
  onToggleComplete,
  onOpenEdit,
  onDelete,
  onStartFocus,
  originalIndex,
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggle = async () => {
    if (task.completed) return;
    setIsCompleting(true);
    try {
      await onToggleComplete(task.id ?? originalIndex, task);
      triggerTaskConfetti();
    } finally {
      setIsCompleting(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(task.id ?? originalIndex, task);
    } finally {
      setIsDeleting(false);
    }
  };

  const priority = task.priority || 'Low';
  const category = task.category || 'Work';
  const dueDate = task.due_date;
  const description = task.description;
  const alarmTime = task.alarm_time;
  const alarmDate = task.alarm_date;
  const overdue = isAlarmOverdue(task);

  // Priority color config
  const priorityTheme = {
    High: {
      strip: 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.6)]',
      badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
      dot: 'bg-rose-500 animate-ping',
      label: 'High Priority',
    },
    Medium: {
      strip: 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]',
      badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
      dot: 'bg-amber-500',
      label: 'Medium',
    },
    Low: {
      strip: 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]',
      badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
      dot: 'bg-emerald-500',
      label: 'Low',
    },
  }[priority] || {
    strip: 'bg-slate-400',
    badge: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
    dot: 'bg-slate-400',
    label: priority,
  };

  // Category Icon
  const categoryIcons = {
    Work: Briefcase,
    Personal: User,
    Study: BookOpen,
    Project: Rocket,
    Health: HeartPulse,
    Finance: DollarSign,
  };
  const CatIcon = categoryIcons[category] || Tag;

  // Format alarm time string
  const formatAlarm = () => {
    if (!alarmTime) return null;
    const [h, m] = alarmTime.split(':').map(Number);
    const date = new Date();
    date.setHours(h, m, 0, 0);
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const targetDate = alarmDate || dueDate;
    if (targetDate) {
      const friendlyDate = formatFriendlyDate(targetDate);
      return `${friendlyDate}, ${timeStr}`;
    }
    return `Today, ${timeStr}`;
  };

  const alarmDisplay = formatAlarm();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.15 } }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={`group relative overflow-hidden rounded-2xl sm:rounded-3xl border transition-all duration-300 p-4 sm:p-5 ${
        task.completed
          ? 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/60 opacity-60'
          : overdue
          ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-400/80 dark:border-rose-800/80 shadow-lg shadow-rose-500/10'
          : 'bg-white/90 dark:bg-slate-900/70 backdrop-blur-xl border-slate-200/90 dark:border-white/10 hover:border-indigo-500/40 dark:hover:border-cyan-400/40 shadow-md hover:shadow-xl shadow-slate-200/40 dark:shadow-black/50'
      }`}
    >
      {/* Priority Strip on Left Border */}
      {!task.completed && (
        <div className={`absolute left-0 inset-y-0 w-1.5 rounded-l-3xl ${priorityTheme.strip}`} />
      )}

      {/* Overdue Warning Banner */}
      {overdue && !task.completed && (
        <div className="flex items-center gap-1.5 px-3 py-1 mb-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>⏰ Reminder Overdue! Time has passed.</span>
        </div>
      )}

      <div className="flex items-start justify-between gap-3 relative z-10">
        {/* Left Section: Checkbox + Title + Badges */}
        <div className="flex items-start gap-3.5 flex-1 min-w-0">
          {/* Animated Circular Checkbox */}
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={handleToggle}
            disabled={isCompleting || task.completed}
            className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer border ${
              task.completed
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 border-transparent shadow-md shadow-emerald-500/30 text-white'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-indigo-500 dark:hover:border-cyan-400 hover:bg-indigo-50 dark:hover:bg-cyan-950/30'
            }`}
          >
            {isCompleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
            ) : task.completed ? (
              <Check className="w-4 h-4 stroke-[3]" />
            ) : (
              <div className="w-2 h-2 rounded-full bg-transparent group-hover:bg-indigo-400/40 transition-colors" />
            )}
          </motion.button>

          {/* Task Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2 mb-1.5">
              {/* Task Title */}
              <h3
                onClick={handleToggle}
                className={`text-sm sm:text-base font-bold leading-snug cursor-pointer transition-colors ${
                  task.completed
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-cyan-300'
                }`}
              >
                {task.task}
              </h3>
            </div>

            {/* Badges Bar (Category, Priority, Alarm, Due Date) */}
            <div className="flex items-center flex-wrap gap-2 text-xs">
              {/* Category Pill */}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-bold text-[11px] bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80">
                <CatIcon className="w-3 h-3 text-indigo-500 dark:text-cyan-400" />
                <span>{category}</span>
              </span>

              {/* Priority Pill */}
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-bold text-[11px] border ${priorityTheme.badge}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${priorityTheme.dot}`} />
                <span>{priorityTheme.label}</span>
              </span>

              {/* Alarm Badge */}
              {alarmDisplay && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg font-bold text-[11px] border transition-all ${
                    overdue && !task.completed
                      ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/40 animate-pulse'
                      : 'bg-indigo-500/10 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-400 border-indigo-500/25 dark:border-cyan-500/30'
                  }`}
                >
                  <Bell className="w-3 h-3" />
                  <span>{alarmDisplay}</span>
                </span>
              )}

              {/* Due Date Pill */}
              {dueDate && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                  <Calendar className="w-3 h-3" />
                  <span>{dueDate}</span>
                </span>
              )}
            </div>

            {/* Expandable Details / Description */}
            {description && (
              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                >
                  <span>{isExpanded ? 'Hide details' : 'View details'}</span>
                  {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                <AnimatePresence>
                  {isExpanded && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800/80"
                    >
                      {description}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Focus Button */}
          {!task.completed && onStartFocus && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => onStartFocus(task)}
              title="Start Deep Focus (Pomodoro + Lofi Beats)"
              className="p-2 rounded-xl text-amber-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-transparent hover:border-amber-500/30 transition-all cursor-pointer"
            >
              <Target className="w-4 h-4" />
            </motion.button>
          )}

          {/* Edit Button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onOpenEdit(task.id ?? originalIndex, task)}
            title="Edit Task & Alarm"
            className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-cyan-400 hover:bg-indigo-50 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all cursor-pointer"
          >
            <Edit2 className="w-4 h-4" />
          </motion.button>

          {/* Delete Button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleDelete}
            disabled={isDeleting}
            title="Delete Task"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800/60 transition-all cursor-pointer"
          >
            {isDeleting ? (
              <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
