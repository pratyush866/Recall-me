import React, { useState, useMemo } from 'react';
import {
  X,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  CheckCircle2,
  Bell,
  Sparkles,
  Filter,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateString } from '../utils/dateUtils';

export default function CalendarModal({
  isOpen,
  onClose,
  tasks = [],
  selectedDateFilter,
  onSelectDateFilter,
  onOpenCreateWithDate,
}) {
  // Calendar month viewing state
  const [viewDate, setViewDate] = useState(() => new Date());
  // Selected date in calendar (YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState(() => {
    return selectedDateFilter || getLocalDateString();
  });

  const todayStr = useMemo(() => getLocalDateString(), []);

  // Compute tasks mapping by date
  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      const d = t.due_date || t.alarm_date;
      if (d) {
        if (!map[d]) map[d] = [];
        map[d].push(t);
      }
    });
    return map;
  }, [tasks]);

  // Generate calendar days for viewDate
  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sunday
    const totalDays = lastDayOfMonth.getDate();

    const days = [];

    // Previous month padding
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const dayNum = prevMonthLastDay - i;
      const d = new Date(year, month - 1, dayNum);
      const dateStr = getLocalDateString(d);
      days.push({
        date: d,
        dateStr,
        dayNum,
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let i = 1; i <= totalDays; i++) {
      const d = new Date(year, month, i);
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({
        date: d,
        dateStr,
        dayNum: i,
        isCurrentMonth: true,
      });
    }

    // Next month padding to make full 35 or 42 grid
    const remaining = 42 - days.length;
    if (remaining < 7) {
      for (let i = 1; i <= remaining; i++) {
        const d = new Date(year, month + 1, i);
        const dateStr = getLocalDateString(d);
        days.push({
          date: d,
          dateStr,
          dayNum: i,
          isCurrentMonth: false,
        });
      }
    }

    return days;
  }, [viewDate]);

  const monthYearStr = useMemo(() => {
    return viewDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewDate]);

  const prevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewDate(now);
    setSelectedDate(todayStr);
  };

  const selectedDateTasks = useMemo(() => {
    return tasksByDate[selectedDate] || [];
  }, [tasksByDate, selectedDate]);

  const formattedSelectedDate = useMemo(() => {
    try {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return selectedDate;
    }
  }, [selectedDate]);

  const handleApplyFilter = () => {
    onSelectDateFilter(selectedDate);
    onClose();
  };

  const handleClearFilter = () => {
    onSelectDateFilter(null);
    onClose();
  };

  const handleAddTaskForDate = () => {
    onClose();
    if (onOpenCreateWithDate) {
      onOpenCreateWithDate(selectedDate);
    }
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

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 16 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-black/70 z-10 my-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-400 p-0.5 shadow-lg shadow-indigo-600/30">
                  <div className="w-full h-full bg-white dark:bg-slate-950 rounded-[14px] flex items-center justify-center text-indigo-600 dark:text-cyan-400">
                    <CalendarIcon className="w-5 h-5" />
                  </div>
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight flex items-center gap-2">
                    <span>Task Calendar</span>
                    <span className="text-[10px] bg-indigo-500/15 text-indigo-600 dark:text-cyan-400 px-2 py-0.5 rounded-full font-bold">
                      Pick Date
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Select any date to view scheduled tasks or plan ahead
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

            {/* Calendar Controls (Month Navigation + Today) */}
            <div className="flex items-center justify-between mt-4 mb-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevMonth}
                  title="Previous month"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  title="Next month"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white ml-2">
                  {monthYearStr}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-500/10 dark:bg-cyan-500/10 text-indigo-600 dark:text-cyan-400 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Today</span>
                </button>
              </div>
            </div>

            {/* Days of Week Header */}
            <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-1">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {/* Month Grid Cells */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((cell, idx) => {
                const isSelected = cell.dateStr === selectedDate;
                const isToday = cell.dateStr === todayStr;
                const dayTasks = tasksByDate[cell.dateStr] || [];
                const hasTasks = dayTasks.length > 0;

                return (
                  <button
                    key={`${cell.dateStr}-${idx}`}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`h-11 sm:h-12 rounded-xl flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-extrabold shadow-md shadow-indigo-600/30 scale-105 z-10 ring-2 ring-cyan-400/50'
                        : isToday
                        ? 'border-2 border-indigo-500 dark:border-cyan-400 bg-indigo-500/10 dark:bg-cyan-500/10 text-indigo-600 dark:text-cyan-300 font-bold'
                        : cell.isCurrentMonth
                        ? 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-semibold'
                        : 'text-slate-300 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-900/40 text-xs'
                    }`}
                  >
                    <span className="text-xs">{cell.dayNum}</span>

                    {/* Task indicator dots */}
                    {hasTasks && (
                      <div className="flex items-center gap-0.5 mt-0.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-cyan-300' : 'bg-indigo-500 dark:bg-cyan-400'
                          }`}
                        />
                        {dayTasks.length > 1 && (
                          <span
                            className={`text-[8px] font-bold leading-none ${
                              isSelected ? 'text-cyan-100' : 'text-indigo-500 dark:text-cyan-400'
                            }`}
                          >
                            {dayTasks.length}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Date Agenda Details Box */}
            <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Tasks for:
                  </span>
                  <span className="text-xs font-black text-indigo-600 dark:text-cyan-400">
                    {formattedSelectedDate}
                  </span>
                  {selectedDate === todayStr && (
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold px-1.5 py-0.2 rounded-full">
                      Today
                    </span>
                  )}
                </div>

                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {selectedDateTasks.length} {selectedDateTasks.length === 1 ? 'task' : 'tasks'}
                </span>
              </div>

              {/* Task Items Preview List */}
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {selectedDateTasks.length > 0 ? (
                  selectedDateTasks.map((t, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            t.completed
                              ? 'bg-emerald-500'
                              : t.priority === 'High'
                              ? 'bg-rose-500'
                              : 'bg-indigo-500'
                          }`}
                        />
                        <span
                          className={`truncate font-semibold ${
                            t.completed
                              ? 'line-through text-slate-400'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {t.task}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {t.alarm_time && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-500 dark:text-cyan-400 bg-indigo-500/10 px-1.5 py-0.5 rounded-md">
                            <Clock className="w-2.5 h-2.5" />
                            {t.alarm_time}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400 font-medium">
                          {t.category || 'Work'}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2 text-center">
                    No tasks scheduled for this date.
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Actions Bar */}
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {/* Add Task for this Date */}
                <button
                  type="button"
                  onClick={handleAddTaskForDate}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-500/10 dark:bg-cyan-500/10 text-indigo-600 dark:text-cyan-400 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add for this Date</span>
                </button>

                {/* Clear filter if active */}
                {selectedDateFilter && (
                  <button
                    type="button"
                    onClick={handleClearFilter}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear Filter</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* View/Filter on Main Page */}
                <button
                  type="button"
                  onClick={handleApplyFilter}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/30 cursor-pointer flex items-center gap-1.5"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>View Tasks ({selectedDateTasks.length})</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
