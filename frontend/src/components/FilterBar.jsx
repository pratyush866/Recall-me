import React from 'react';
import { Search, X, Layers, Clock, CheckCircle2, ArrowUpDown, Filter, Briefcase, User, BookOpen, Rocket, HeartPulse, DollarSign, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export default function FilterBar({
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  selectedCategory,
  onCategoryChange,
  counts,
}) {
  const tabs = [
    { id: 'all', label: 'All', count: counts.all, icon: Layers },
    { id: 'today', label: 'Today', count: counts.today || 0, icon: Sparkles },
    { id: 'pending', label: 'Active', count: counts.pending, icon: Clock },
    { id: 'completed', label: 'Done', count: counts.completed, icon: CheckCircle2 },
  ];

  const categories = [
    { id: 'All', label: 'All', icon: null },
    { id: 'Work', label: 'Work', icon: Briefcase, color: 'text-indigo-500' },
    { id: 'Personal', label: 'Personal', icon: User, color: 'text-purple-500' },
    { id: 'Study', label: 'Study', icon: BookOpen, color: 'text-cyan-500' },
    { id: 'Project', label: 'Project', icon: Rocket, color: 'text-amber-500' },
    { id: 'Health', label: 'Health', icon: HeartPulse, color: 'text-emerald-500' },
    { id: 'Finance', label: 'Finance', icon: DollarSign, color: 'text-rose-500' },
  ];

  return (
    <div className="space-y-3 pt-2">
      {/* Search & Sort Controls */}
      <div className="flex items-center gap-2.5">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks, categories..."
            className="w-full bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/90 focus:border-indigo-500 dark:focus:border-cyan-400 focus:ring-2 focus:ring-indigo-500/20 dark:focus:ring-cyan-500/20 pl-10 pr-9 py-2.5 rounded-2xl text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none transition-all shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sort Selector */}
        <div className="relative shrink-0">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </div>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/90 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-2xl pl-8 pr-7 py-2.5 focus:border-indigo-500 dark:focus:border-cyan-400 focus:outline-none appearance-none cursor-pointer shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all"
          >
            <option value="default">Sort by</option>
            <option value="priority">Priority</option>
            <option value="dueDate">Due Date</option>
            <option value="name">Alphabetical</option>
          </select>
        </div>
      </div>

      {/* Segmented Filter Slider */}
      <div className="grid grid-cols-2 sm:grid-cols-4 bg-slate-100/90 dark:bg-slate-950/70 p-1 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl relative gap-1 shadow-inner">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = filter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onFilterChange(tab.id)}
              className={`relative flex items-center justify-center gap-2 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer z-10 ${
                isActive
                  ? 'text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeFilterTab"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  className="absolute inset-0 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 rounded-xl shadow-md -z-10"
                />
              )}
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-0.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1 mr-1 shrink-0">
          <Filter className="w-3 h-3 text-indigo-500" />
        </span>
        {categories.map((cat) => {
          const isCatActive = selectedCategory === cat.id;
          const CatIcon = cat.icon;
          return (
            <motion.button
              key={cat.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => onCategoryChange(cat.id)}
              className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                isCatActive
                  ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-white/80 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {CatIcon && <CatIcon className={`w-3.5 h-3.5 ${isCatActive ? 'text-white' : cat.color}`} />}
              <span>{cat.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
