import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Header from './components/Header';
import StatsBar from './components/StatsBar';
import TaskInput from './components/TaskInput';
import FilterBar from './components/FilterBar';
import TaskList from './components/TaskList';
import CreateTaskModal from './components/CreateTaskModal';
import EditModal from './components/EditModal';
import InstallModal from './components/InstallModal';
import SettingsModal from './components/SettingsModal';
import CalendarModal from './components/CalendarModal';
import BottomNav from './components/BottomNav';
import FocusModal from './components/FocusModal';
import { getStreak, recordTaskCompletion } from './utils/streakEngine';
import { saveLocalTasks } from './utils/offlineStorage';
import * as api from './api';
import { RefreshCw, CheckCircle2, Bell, X, Calendar as CalendarIcon, Volume2, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  checkAlarms,
  requestNotificationPermission,
  playAlarmSound,
  speakAlarmAnnouncement,
  stopSpeaking,
} from './utils/alarmEngine';
import { getLocalDateString } from './utils/dateUtils';
import './App.css';

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 28,
    filter: 'blur(8px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [connectionMode, setConnectionMode] = useState(() => api.getConnectionMode());
  const [filter, setFilter] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editModal, setEditModal] = useState({
    isOpen: false,
    index: null,
    taskData: null,
  });
  const [toast, setToast] = useState(null);
  // Alarm-specific toast (separate, more prominent)
  const [alarmToast, setAlarmToast] = useState(null);
  // PWA Install state
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  // Settings & Streak state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [streakCount, setStreakCount] = useState(() => getStreak().count);
  // Calendar & Date Filter state
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDateFilter, setSelectedDateFilter] = useState(null);
  const [createModalInitialDate, setCreateModalInitialDate] = useState('');

  // Deep Focus Mode state
  const [isFocusOpen, setIsFocusOpen] = useState(false);
  const [focusTargetTask, setFocusTargetTask] = useState(null);

  const handleOpenFocus = (targetTask = null) => {
    setFocusTargetTask(targetTask || null);
    setIsFocusOpen(true);
  };

  const cursorGlowRef = useRef(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  // ─── Theme ───────────────────────────────────────────────────────────────
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('personal_work_theme') || localStorage.getItem('pytask_theme');
    return saved ? saved === 'dark' : true; // Default to dark mode for ultra-modern aesthetic
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('personal_work_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('personal_work_theme', 'light');
    }
  }, [darkMode]);

  // ─── PWA Install Listener ────────────────────────────────────────────────
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      showToast('Personal Work installed on your device! 📲');
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // ─── Cursor Glow ─────────────────────────────────────────────────────────
  useEffect(() => {
    const handleMouseMove = (event) => {
      if (!cursorGlowRef.current) return;
      cursorGlowRef.current.style.setProperty('--mouse-x', `${event.clientX}px`);
      cursorGlowRef.current.style.setProperty('--mouse-y', `${event.clientY}px`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const toggleTheme = () => setDarkMode((prev) => !prev);

  // ─── Toast ───────────────────────────────────────────────────────────────
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ─── Alarm Toast ─────────────────────────────────────────────────────────
  const showAlarmToast = useCallback((task) => {
    setAlarmToast(task);
    // Don't auto-close alarm toast — user must dismiss it
  }, []);

  const dismissAlarmToast = () => {
    stopSpeaking();
    setAlarmToast(null);
  };

  // Snooze: play sound again in 5 minutes
  const snoozeAlarm = () => {
    stopSpeaking();
    const currentToast = alarmToast;
    setAlarmToast(null);
    setTimeout(() => {
      playAlarmSound();
      speakAlarmAnnouncement(currentToast);
      setAlarmToast(currentToast);
    }, 5 * 60 * 1000);
    showToast('Snoozed for 5 minutes ⏰', 'info');
  };

  // ─── Load Tasks ──────────────────────────────────────────────────────────
  const loadTasks = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      setError(null);
      const data = await api.fetchTasks();
      setTasks(data || []);
      setConnectionMode(api.getConnectionMode());
      if (isManualRefresh) showToast('Tasks synced', 'info');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Could not connect to database.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadTasks(); }, []);

  // ─── Supabase Realtime Subscription (syncs phone and laptop live!) ─────────
  useEffect(() => {
    const unsubscribe = api.subscribeToRealtimeTasks(() => {
      loadTasks();
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // ─── Request Notification Permission on load ──────────────────────────────
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // ─── Alarm Checker — runs every 30 seconds ────────────────────────────────
  useEffect(() => {
    const tick = () => {
      checkAlarms(tasksRef.current, (firedTask) => {
        showAlarmToast(firedTask);
      });
    };
    // Fire once immediately in case app opened right on the alarm minute
    tick();
    const intervalId = setInterval(tick, 5 * 1000); // every 5 seconds for instant trigger
    return () => clearInterval(intervalId);
  }, [showAlarmToast]);

  // ─── CRUD Handlers ────────────────────────────────────────────────────────
  const handleAddTask = async (taskPayload) => {
    await api.addTask(taskPayload);
    await loadTasks();
    showToast('Task added! ✨');
  };

  const handleToggleComplete = async (identifier, taskObj) => {
    await api.completeTask(identifier, taskObj);
    const newStreak = recordTaskCompletion();
    setStreakCount(newStreak);
    await loadTasks();
    showToast('Task completed! 🎉');
  };

  const handleOpenEdit = (identifier, taskData) => {
    setEditModal({ isOpen: true, index: identifier, taskData });
  };

  const handleSaveEdit = async (updatedTaskPayload) => {
    if (editModal.index !== null) {
      await api.editTask(editModal.index, updatedTaskPayload, editModal.taskData);
      await loadTasks();
      showToast('Task updated! ✏️');
    }
  };

  const handleDeleteTask = async (identifier, taskObj) => {
    await api.deleteTask(identifier, taskObj);
    await loadTasks();
    showToast('Task removed', 'info');
  };

  // ─── Filter / Sort Logic ──────────────────────────────────────────────────
  const filteredTasks = useMemo(() => {
    const priorityWeight = { High: 3, Medium: 2, Low: 1 };

    const todayStr = getLocalDateString();

    const isTaskForToday = (t) => {
      if (t.alarm_date && t.alarm_date === todayStr) return true;
      if (t.due_date && t.due_date === todayStr) return true;
      if (t.alarm_time && (!t.alarm_date || t.alarm_date === todayStr)) return true;
      return false;
    };

    let result = tasks
      .map((task, originalIndex) => ({ task, originalIndex }))
      .filter(({ task }) => {
        if (selectedDateFilter) {
          const taskDate = task.due_date || task.alarm_date;
          if (taskDate !== selectedDateFilter) return false;
        }
        if (filter === 'pending' && task.completed) return false;
        if (filter === 'completed' && !task.completed) return false;
        if (filter === 'today' && (!isTaskForToday(task) || task.completed)) return false;
        if (selectedCategory !== 'All' && (task.category || 'Work') !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = (task.task || '').toLowerCase().includes(q);
          const matchDesc = (task.description || '').toLowerCase().includes(q);
          const matchCat = (task.category || '').toLowerCase().includes(q);
          return matchTitle || matchDesc || matchCat;
        }
        return true;
      });

    if (sortBy === 'priority') {
      result.sort((a, b) => (priorityWeight[b.task.priority] || 1) - (priorityWeight[a.task.priority] || 1));
    } else if (sortBy === 'dueDate') {
      result.sort((a, b) => {
        if (!a.task.due_date) return 1;
        if (!b.task.due_date) return -1;
        return a.task.due_date.localeCompare(b.task.due_date);
      });
    } else if (sortBy === 'name') {
      result.sort((a, b) => (a.task.task || '').localeCompare(b.task.task || ''));
    }

    return result;
  }, [tasks, filter, selectedCategory, searchQuery, sortBy, selectedDateFilter]);

  const counts = useMemo(() => {
    const todayStr = getLocalDateString();
    const isToday = (t) => {
      if (t.alarm_date && t.alarm_date === todayStr) return true;
      if (t.due_date && t.due_date === todayStr) return true;
      if (t.alarm_time && (!t.alarm_date || t.alarm_date === todayStr)) return true;
      return false;
    };

    return {
      all: tasks.length,
      today: tasks.filter((t) => !t.completed && isToday(t)).length,
      pending: tasks.filter((t) => !t.completed).length,
      completed: tasks.filter((t) => t.completed).length,
    };
  }, [tasks]);

  return (
    <div
      ref={cursorGlowRef}
      className="pytask-page min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative overflow-x-hidden transition-colors duration-500"
    >
      {/* Animated background */}
      <div className="pytask-grid pointer-events-none" />
      <div className="pytask-orb pytask-orb-one pointer-events-none" />
      <div className="pytask-orb pytask-orb-two pointer-events-none" />
      <div className="pytask-orb pytask-orb-three pointer-events-none" />
      <div className="pytask-cursor-glow pointer-events-none" />
      <div className="pytask-top-light pointer-events-none" />

      {/* ─── ALARM TOAST — big prominent banner ────────────────────────────── */}
      <AnimatePresence>
        {alarmToast && (
          <motion.div
            initial={{ opacity: 0, y: -80 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -80 }}
            transition={{ type: 'spring', damping: 22, stiffness: 280 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-sm"
          >
            <div className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 rounded-2xl shadow-2xl shadow-indigo-500/40 p-4">
              {/* Shimmer */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-[shimmer_2.5s_infinite]" />

              <div className="flex items-start gap-3 relative z-10">
                {/* Bell icon pulsing */}
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0 animate-bounce">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white/80 uppercase tracking-widest mb-0.5">
                    ⏰ Personal Work Reminder
                  </p>
                  <p className="text-sm font-extrabold text-white leading-tight truncate">
                    {alarmToast.task}
                  </p>
                  <p className="text-xs text-white/70 mt-0.5">
                    📁 {alarmToast.category || 'Task'} · {alarmToast.priority || 'Medium'} priority
                  </p>
                  {/* Action buttons */}
                  <div className="flex flex-wrap items-center gap-2 mt-2.5">
                    <button
                      onClick={() => {
                        const target = alarmToast;
                        dismissAlarmToast();
                        handleOpenFocus(target);
                      }}
                      title="Start 25m Deep Focus Session with Lofi Beats"
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-all cursor-pointer shadow-md inline-flex items-center gap-1.5"
                    >
                      <Target className="w-3.5 h-3.5" />
                      <span>Start Focus (25m) 🎧</span>
                    </button>
                    <button
                      onClick={() => speakAlarmAnnouncement(alarmToast)}
                      title="बोलकर सुनाएं (Repeat Voice)"
                      className="px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                      <span>Repeat Voice 🗣️</span>
                    </button>
                    <button
                      onClick={snoozeAlarm}
                      className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all cursor-pointer"
                    >
                      💤 Snooze 5m
                    </button>
                    <button
                      onClick={dismissAlarmToast}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                    >
                      Got it ✓
                    </button>
                  </div>
                </div>
                {/* Close */}
                <button
                  onClick={dismissAlarmToast}
                  className="p-1 rounded-lg hover:bg-white/20 text-white/70 hover:text-white transition-all cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Regular Toast ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold backdrop-blur-xl border pointer-events-none ${
              toast.type === 'info'
                ? 'bg-slate-800/90 border-slate-700 text-slate-100'
                : 'bg-emerald-800/90 border-emerald-700 text-emerald-100'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Main Content ─────────────────────────────────────────────────────── */}
      <motion.div
        className="w-full flex flex-col items-center py-6 sm:py-10 px-3.5 sm:px-6 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <main className="w-full max-w-2xl sm:max-w-3xl relative">
          {/* Header */}
          <motion.div variants={itemVariants} className="pytask-section pytask-header-section">
            <Header
              onOpenCreateModal={() => {
                setCreateModalInitialDate('');
                setIsCreateModalOpen(true);
              }}
              onOpenInstallModal={() => setIsInstallModalOpen(true)}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onOpenCalendar={() => setIsCalendarOpen(true)}
              onOpenFocus={() => handleOpenFocus()}
              selectedDateFilter={selectedDateFilter}
              streakCount={streakCount}
              tasksCount={counts.all}
              completedCount={counts.completed}
              darkMode={darkMode}
              onToggleTheme={toggleTheme}
              isOffline={api.isOffline()}
              connectionMode={connectionMode}
            />
          </motion.div>

          {/* Stats Bar */}
          <motion.div variants={itemVariants} className="pytask-section mt-5 sm:mt-6">
            <StatsBar tasks={tasks} />
          </motion.div>

          {/* Quick Add Input */}
          <motion.div variants={itemVariants} className="pytask-section pytask-input-section mt-4 sm:mt-5">
            <div className="pytask-section-glow" />
            <TaskInput onAddTask={handleAddTask} loading={loading} />
          </motion.div>

          {/* Filters */}
          <motion.div variants={itemVariants} className="pytask-section mt-4 sm:mt-5">
            <FilterBar
              filter={filter}
              onFilterChange={setFilter}
              counts={counts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              tasks={tasks}
            />
          </motion.div>

          {/* Refresh Button */}
          <motion.div variants={itemVariants} className="flex justify-between items-center mt-4 sm:mt-5 mb-2 px-0.5">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tasks
            </p>
            <button
              type="button"
              onClick={() => loadTasks(true)}
              disabled={refreshing}
              title="Refresh tasks"
              className="pytask-refresh-button inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Syncing...' : 'Sync'}
            </button>
          </motion.div>

          {/* Active Date Filter Banner */}
          {selectedDateFilter && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between px-3.5 py-2.5 mb-3 rounded-2xl bg-gradient-to-r from-violet-600/15 via-indigo-600/15 to-cyan-500/15 border border-indigo-500/30 dark:border-cyan-500/30 text-xs shadow-sm"
            >
              <div className="flex items-center gap-2 text-indigo-950 dark:text-cyan-200 font-bold">
                <CalendarIcon className="w-4 h-4 text-indigo-500 dark:text-cyan-400" />
                <span>
                  Showing tasks for: <u>{selectedDateFilter}</u> ({filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCalendarOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 cursor-pointer shadow-sm text-[11px]"
                >
                  Change Date
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  title="Clear date filter"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Task List */}
          <motion.div variants={itemVariants}>
            <TaskList
              filteredTasks={filteredTasks}
              onToggleComplete={handleToggleComplete}
              onOpenEdit={handleOpenEdit}
              onDelete={handleDeleteTask}
              onStartFocus={handleOpenFocus}
              loading={loading}
              error={error}
              totalTasks={counts.all}
              completedTasks={counts.completed}
            />
          </motion.div>

          {/* Footer */}
          <motion.div variants={itemVariants} className="flex justify-center mt-10 sm:mt-14 pb-20 sm:pb-6">
            <div className="pytask-footer-badge">
              <div className="pytask-live-dot" />
              <span>Personal Work • Smart Alarm System Active</span>
            </div>
          </motion.div>
        </main>
      </motion.div>

      {/* ─── Modals ───────────────────────────────────────────────────────────── */}
      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setCreateModalInitialDate('');
        }}
        onAddTask={handleAddTask}
        initialDueDate={createModalInitialDate}
      />

      <EditModal
        isOpen={editModal.isOpen}
        taskData={editModal.taskData}
        onSave={handleSaveEdit}
        onClose={() => setEditModal({ isOpen: false, index: null, taskData: null })}
      />

      <InstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        onInstallSuccess={() => showToast('App Installed to Home Screen! 🎉')}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        tasks={tasks}
        onShowToast={showToast}
        onConfigChanged={() => {
          loadTasks(true);
          setConnectionMode(api.getConnectionMode());
        }}
      />

      <CalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        tasks={tasks}
        selectedDateFilter={selectedDateFilter}
        onSelectDateFilter={(date) => setSelectedDateFilter(date)}
        onOpenCreateWithDate={(date) => {
          setCreateModalInitialDate(date);
          setIsCreateModalOpen(true);
        }}
      />

      {/* Deep Focus Mode with Pomodoro & Ambient Lofi Beats */}
      <FocusModal
        isOpen={isFocusOpen}
        onClose={() => setIsFocusOpen(false)}
        task={focusTargetTask}
        tasks={tasks}
        onCompleteTask={handleToggleComplete}
        onShowToast={showToast}
      />

      {/* Mobile-Friendly Floating Bottom Navigation Dock */}
      <BottomNav
        activeFilter={filter}
        onFilterChange={setFilter}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenFocus={() => handleOpenFocus()}
        todayCount={counts.today}
        pendingCount={counts.pending}
      />
    </div>
  );
}
