import React from 'react';
import { motion } from 'framer-motion';

/**
 * AppLogo Component
 * Futuristic, branded visual identity for Recall-me (Personal Work).
 * Replaces the generic checkbox tick with an iconic, illuminated Smart Bell & Sonic Recall Wave crest.
 */
export default function AppLogo({ size = 'md', className = '', onClick }) {
  const sizeMap = {
    sm: 'w-9 h-9',
    md: 'w-11 h-11 sm:w-13 sm:h-13',
    lg: 'w-16 h-16',
  };

  const containerSize = sizeMap[size] || sizeMap.md;

  return (
    <motion.div
      whileHover={{ scale: 1.07 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className={`relative group cursor-pointer shrink-0 select-none ${className}`}
      title="Recall-me • Smart Task & Reminder System"
    >
      {/* Animated Multi-Layer Cosmic Glow Ring */}
      <div className="absolute -inset-1 bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-400 rounded-2xl blur-md opacity-75 group-hover:opacity-100 transition-all duration-500 animate-pulse" />

      {/* Glassmorphic Container with Gradient Border */}
      <div
        className={`relative ${containerSize} rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-[1.5px] shadow-xl shadow-indigo-950/50 border border-indigo-500/30 group-hover:border-cyan-400/60 transition-colors flex items-center justify-center overflow-hidden`}
      >
        {/* Subtle Ambient Radial Backlight */}
        <div className="absolute inset-0 bg-radial from-indigo-500/25 via-transparent to-transparent opacity-70" />

        {/* Custom Handcrafted Vector Emblem */}
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-7 h-7 sm:w-8 sm:h-8 relative z-10 transition-transform duration-300 group-hover:scale-105"
        >
          <defs>
            {/* Primary Gradient: Violet -> Indigo -> Electric Cyan */}
            <linearGradient id="recall-grad-primary" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="50%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>

            {/* Glowing Clapper Gradient */}
            <linearGradient id="recall-clapper-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#E0E7FF" />
            </linearGradient>

            {/* Soft Outer Filter */}
            <filter id="recall-subtle-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Left Sonic Recall Sound Waves */}
          <path
            d="M9 19 C7.5 22 7.5 26 9 29"
            stroke="url(#recall-grad-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="opacity-75 group-hover:opacity-100 transition-opacity"
          />
          <path
            d="M5 15 C2.5 20 2.5 28 5 33"
            stroke="url(#recall-grad-primary)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="1.5 3"
            className="opacity-40 group-hover:opacity-75 transition-opacity"
          />

          {/* Right Sonic Recall Sound Waves */}
          <path
            d="M39 19 C40.5 22 40.5 26 39 29"
            stroke="url(#recall-grad-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="opacity-75 group-hover:opacity-100 transition-opacity"
          />
          <path
            d="M43 15 C45.5 20 45.5 28 43 33"
            stroke="url(#recall-grad-primary)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="1.5 3"
            className="opacity-40 group-hover:opacity-75 transition-opacity"
          />

          {/* Bell Top Crown Hanger */}
          <path
            d="M24 7 C22.34 7 21 8.34 21 10 C21 10.3 21.05 10.6 21.15 10.9 C22 10.85 23 10.8 24 10.8 C25 10.8 26 10.85 26.85 10.9 C26.95 10.6 27 10.3 27 10 C27 8.34 25.66 7 24 7 Z"
            fill="url(#recall-grad-primary)"
          />

          {/* Main Aerodynamic Smart Bell Silhouette */}
          <path
            d="M24 11 C18.5 11 16.5 16 16.5 22 C16.5 26.5 14.8 29 13.7 30.5 C13.2 31.2 13.6 32 14.4 32 L33.6 32 C34.4 32 34.8 31.2 34.3 30.5 C33.2 29 31.5 26.5 31.5 22 C31.5 16 29.5 11 24 11 Z"
            fill="url(#recall-grad-primary)"
            filter="url(#recall-subtle-glow)"
          />

          {/* Bell Base Light Flare */}
          <path
            d="M15 32 C19 33.5 29 33.5 33 32"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="opacity-60"
          />

          {/* Floating Energy Clapper Orb */}
          <circle cx="24" cy="36.5" r="2.8" fill="url(#recall-clapper-grad)" />
          <circle cx="24" cy="36.5" r="1.2" fill="#FFFFFF" />

          {/* Brilliant 4-Point Focal Spark inside the bell */}
          <path
            d="M24 19 L24.8 21.8 L27.5 22.5 L24.8 23.2 L24 26 L23.2 23.2 L20.5 22.5 L23.2 21.8 Z"
            fill="#FFFFFF"
            className="opacity-95 group-hover:scale-125 transition-transform origin-center"
          />
        </svg>

        {/* Live Active Dot in Corner */}
        <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400 shadow-[0_0_6px_#22d3ee]" />
        </span>
      </div>
    </motion.div>
  );
}
