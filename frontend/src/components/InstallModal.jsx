import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Download,
  Share2,
  PlusSquare,
  CheckCircle2,
  Wifi,
  Laptop,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function InstallModal({ isOpen, onClose, deferredPrompt, onInstallSuccess }) {
  const [activeTab, setActiveTab] = useState('android');
  const [installing, setInstalling] = useState(false);

  if (!isOpen) return null;

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        if (onInstallSuccess) onInstallSuccess();
        onClose();
      }
    } catch (err) {
      console.warn('Install error:', err);
    } finally {
      setInstalling(false);
    }
  };

  // Get current host / local network URL
  const currentHost = window.location.hostname;
  const currentPort = window.location.port ? `:${window.location.port}` : '';
  const currentOrigin = `${window.location.protocol}//${currentHost}${currentPort}`;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-black/60 z-10 my-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-400 p-0.5 shadow-lg shadow-indigo-600/30">
                <div className="w-full h-full bg-white dark:bg-slate-950 rounded-[14px] flex items-center justify-center text-indigo-600 dark:text-cyan-400">
                  <Smartphone className="w-5 h-5" />
                </div>
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                  Install Personal Work App
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Run as a real app on your Phone or PC
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Device Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-2xl mt-4 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'android'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Android / PC
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('iphone')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'iphone'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              iPhone (iOS)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('network')}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'network'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Open on Mobile
            </button>
          </div>

          {/* Tab 1: Android / PC */}
          {activeTab === 'android' && (
            <div className="mt-4 space-y-3.5">
              {deferredPrompt ? (
                <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-center">
                  <p className="text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 mb-3">
                    Your browser supports 1-Tap installation!
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleNativeInstall}
                    disabled={installing}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-600/30 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{installing ? 'Installing...' : 'Install Now on Home Screen'}</span>
                  </motion.button>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center font-bold shrink-0">
                      1
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">In Chrome or Edge browser:</p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                        Top right corner mein <b>3 dots menu (⋮)</b> par tap karein.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center font-bold shrink-0">
                      2
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">Install ya Add to Home Screen select karein:</p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                        <b>"Install app"</b> ya <b>"Add to Home Screen"</b> par click karein.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500" />
                    <p className="font-semibold">
                      App aapke phone ke Home Screen par ek native app ki tarah aa jayegi!
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: iPhone (iOS Safari) */}
          {activeTab === 'iphone' && (
            <div className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center font-bold shrink-0">
                  1
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Safari Browser mein kholein:</p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    Safari ke bottom bar mein <b>Share Button (⎋)</b> par tap karein.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center font-bold shrink-0">
                  2
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">"Add to Home Screen" tap karein:</p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    Menu ko scroll karke <b>"Add to Home Screen" (➕)</b> chunein aur 'Add' dabayein.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500" />
                <p className="font-semibold">
                  Personal Work aapke iPhone Home Screen par full-screen app icon ke saath install ho jayegi!
                </p>
              </div>
            </div>
          )}

          {/* Tab 3: Open on Mobile (Wi-Fi Link) */}
          {activeTab === 'network' && (
            <div className="mt-4 space-y-3">
              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/25">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 mb-1.5">
                  <Wifi className="w-4 h-4" />
                  <span>Same Wi-Fi Network Se Phone Par Kholein</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Apne phone ko usi Wi-Fi hotspot se connect karein jisse aapka laptop connect hai, fir phone ke browser mein yeh link kholein:
                </p>

                <div className="mt-2.5 p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 flex items-center justify-between gap-2">
                  <code className="text-xs font-mono font-bold text-indigo-600 dark:text-cyan-400 truncate select-all">
                    {currentOrigin}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(currentOrigin);
                      alert('Link copied to clipboard!');
                    }}
                    className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold cursor-pointer hover:bg-indigo-500 shrink-0"
                  >
                    Copy
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Phone par open hone ke baad upar diye gaye steps se **Install App** karein!
              </p>
            </div>
          )}

          {/* Bottom Close */}
          <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
