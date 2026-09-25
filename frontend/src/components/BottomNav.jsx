import React from 'react';
import { Layers, Sparkles, Clock, Settings, Plus, Target, User } from 'lucide-react';
import { motion } from 'framer-motion';

export default function BottomNav({
  activeFilter,
  onFilterChange,
  onOpenCreateModal,
  onOpenSettings,
  onOpenFocus,
  onOpenAuthModal,
  user = null,
  todayCount,
  pendingCount,
}) {
  return (
    <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] inset-x-3 sm:hidden z-40 pointer-events-none">
      <div className="max-w-md mx-auto bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl border border-slate-200/90 dark:border-white/10 rounded-2xl p-1.5 shadow-2xl shadow-black/40 flex items-center justify-around pointer-events-auto">
        {/* Tab 1: All Tasks */}
        <button
          type="button"
          onClick={() => onFilterChange('all')}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all cursor-pointer relative ${
            activeFilter === 'all'
              ? 'text-indigo-600 dark:text-cyan-400 font-extrabold'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <Layers className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">All</span>
          {activeFilter === 'all' && (
            <motion.div
              layoutId="bottomNavIndicator"
              className="absolute bottom-0 w-4 h-0.5 bg-indigo-600 dark:bg-cyan-400 rounded-full"
            />
          )}
        </button>

        {/* Tab 2: Today's Focus */}
        <button
          type="button"
          onClick={() => onFilterChange('today')}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all cursor-pointer relative ${
            activeFilter === 'today'
              ? 'text-indigo-600 dark:text-cyan-400 font-extrabold'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <div className="relative">
            <Sparkles className="w-5 h-5 mb-0.5" />
            {todayCount > 0 && (
              <span className="absolute -top-1 -right-2 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center shadow-sm">
                {todayCount}
              </span>
            )}
          </div>
          <span className="text-[10px]">Today</span>
          {activeFilter === 'today' && (
            <motion.div
              layoutId="bottomNavIndicator"
              className="absolute bottom-0 w-4 h-0.5 bg-indigo-600 dark:bg-cyan-400 rounded-full"
            />
          )}
        </button>

        {/* Center Floating Create Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={onOpenCreateModal}
          className="w-11 h-11 -mt-4 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-indigo-600/40 cursor-pointer"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>

        {/* Tab 3: Active / Pending */}
        <button
          type="button"
          onClick={() => onFilterChange('pending')}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all cursor-pointer relative ${
            activeFilter === 'pending'
              ? 'text-indigo-600 dark:text-cyan-400 font-extrabold'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <div className="relative">
            <Clock className="w-5 h-5 mb-0.5" />
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-2 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center shadow-sm">
                {pendingCount}
              </span>
            )}
          </div>
          <span className="text-[10px]">Active</span>
          {activeFilter === 'pending' && (
            <motion.div
              layoutId="bottomNavIndicator"
              className="absolute bottom-0 w-4 h-0.5 bg-indigo-600 dark:bg-cyan-400 rounded-full"
            />
          )}
        </button>

        {/* Tab 4: Deep Focus */}
        {onOpenFocus && (
          <button
            type="button"
            onClick={onOpenFocus}
            title="Deep Focus Mode"
            className="flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-all cursor-pointer"
          >
            <Target className="w-5 h-5 mb-0.5 animate-pulse" />
            <span className="text-[10px] font-bold">Focus</span>
          </button>
        )}

        {/* Tab 5: Settings / Sync */}
        <button
          type="button"
          onClick={onOpenAuthModal || onOpenSettings}
          title={user ? `Logged in as ${user.displayName}` : 'Login to sync devices'}
          className="flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
        >
          {user ? (
            <div className="w-5 h-5 rounded-md bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-black text-[9px] flex items-center justify-center mb-0.5 shadow-sm">
              {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
            </div>
          ) : (
            <User className="w-5 h-5 mb-0.5 text-indigo-500" />
          )}
          <span className="text-[10px] font-bold">{user ? (user.displayName || 'Account') : 'Login'}</span>
        </button>
      </div>
    </div>
  );
}
