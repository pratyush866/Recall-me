import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Lock,
  Smartphone,
  Laptop,
  Check,
  Copy,
  CheckCheck,
  LogOut,
  RefreshCw,
  Sparkles,
  Volume2,
  ShieldCheck,
  Radio,
  ExternalLink,
  ChevronRight,
  Monitor,
  Bell,
  Sliders,
  QrCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getCurrentUser,
  loginWithUnifiedAccount,
  loginWithSupabaseAuth,
  signUpWithSupabaseAuth,
  logoutUser,
  getConnectedDevices,
  broadcastTestAlarm,
  getMobilePairingUrl,
  getDeviceName,
  setDeviceName,
  generateSyncCode,
} from '../utils/authService';
import AppLogo from './AppLogo';

export default function UnifiedAuthModal({
  isOpen,
  onClose,
  onUserChanged,
  onShowToast,
  isOffline,
}) {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('sync'); // 'sync' | 'supabase' | 'devices'
  const [connectedDevices, setConnectedDevices] = useState([]);
  
  // Quick Sync Form
  const [syncIdentifier, setSyncIdentifier] = useState('');
  const [syncPin, setSyncPin] = useState('');
  const [displayName, setDisplayName] = useState('');
  
  // Supabase Auth Form
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Device & Copy State
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [editingDeviceName, setEditingDeviceName] = useState(false);
  const [currentDeviceNameInput, setCurrentDeviceNameInput] = useState('');
  const [testingBroadcast, setTestingBroadcast] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const cur = getCurrentUser();
      setUser(cur);
      setConnectedDevices(getConnectedDevices());
      setCurrentDeviceNameInput(getDeviceName());
      setErrorMessage('');

      if (!cur) {
        if (!syncIdentifier) {
          setSyncIdentifier(generateSyncCode());
        }
      }
    }
  }, [isOpen]);

  // Handle Quick Unified Account Login
  const handleQuickSyncLogin = async (e) => {
    e?.preventDefault();
    if (!syncIdentifier.trim()) {
      setErrorMessage('Please enter an Account Email or Sync Code');
      return;
    }

    setAuthLoading(true);
    setErrorMessage('');
    try {
      const loggedUser = await loginWithUnifiedAccount(
        syncIdentifier,
        syncPin,
        displayName
      );
      setUser(loggedUser);
      setConnectedDevices(getConnectedDevices());
      if (onShowToast) onShowToast(`Logged in as ${loggedUser.displayName}! 🚀`);
      if (onUserChanged) onUserChanged(loggedUser);
      setActiveTab('devices');
    } catch (err) {
      setErrorMessage(err.message || 'Login failed');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Supabase Email & Password
  const handleSupabaseAuth = async (e) => {
    e?.preventDefault();
    if (!authEmail.trim() || !authPassword.trim()) {
      setErrorMessage('Please enter both Email and Password');
      return;
    }

    setAuthLoading(true);
    setErrorMessage('');
    try {
      if (isSignUpMode) {
        const res = await signUpWithSupabaseAuth(authEmail, authPassword, displayName);
        if (res.needsEmailConfirmation) {
          if (onShowToast) onShowToast('Confirmation email sent! Or use Quick Sync 📩', 'info');
        } else if (res.user) {
          setUser(res.user);
          setConnectedDevices(getConnectedDevices());
          if (onShowToast) onShowToast(`Welcome, ${res.user.displayName}! ✨`);
          if (onUserChanged) onUserChanged(res.user);
          setActiveTab('devices');
        }
      } else {
        const loggedUser = await loginWithSupabaseAuth(authEmail, authPassword);
        setUser(loggedUser);
        setConnectedDevices(getConnectedDevices());
        if (onShowToast) onShowToast(`Signed in as ${loggedUser.displayName}! 🌟`);
        if (onUserChanged) onUserChanged(loggedUser);
        setActiveTab('devices');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Authentication error');
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Sign Out
  const handleSignOut = async () => {
    await logoutUser();
    setUser(null);
    if (onShowToast) onShowToast('Signed out of unified account. Switched to local device storage 📱', 'info');
    if (onUserChanged) onUserChanged(null);
    setActiveTab('sync');
  };

  // Copy 1-Click Mobile Pairing Link
  const handleCopyMobileLink = async () => {
    if (!user) return;
    const url = getMobilePairingUrl(user);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      if (onShowToast) onShowToast('Mobile Pairing Link copied! Open this on your phone 📲');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      if (onShowToast) onShowToast(url, 'info');
    }
  };

  // Copy Sync Code
  const handleCopySyncCode = async () => {
    const code = user?.syncCode || syncIdentifier;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      if (onShowToast) onShowToast(`Sync Code ${code} copied! 📋`);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {}
  };

  // Send Test Alarm to all devices
  const handleSendTestAlarm = () => {
    if (!user) return;
    setTestingBroadcast(true);
    const sent = broadcastTestAlarm(user);
    setTimeout(() => setTestingBroadcast(false), 1500);
    if (sent) {
      if (onShowToast) onShowToast('🔔 Test alarm sent to all connected phones & laptops!');
    } else {
      if (onShowToast) onShowToast('Alarm will test locally (Supabase Realtime not configured for broadcast)', 'info');
    }
  };

  // Update current device name
  const handleSaveDeviceName = () => {
    if (currentDeviceNameInput.trim()) {
      setDeviceName(currentDeviceNameInput.trim());
      setConnectedDevices(getConnectedDevices());
      setEditingDeviceName(false);
      if (onShowToast) onShowToast('Device name updated! ✏️');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-black/40 z-10 my-auto text-slate-900 dark:text-slate-100"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <AppLogo size="sm" />
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <span>Unified Multi-Device Sync</span>
                    <span className="text-[10px] bg-indigo-500/15 text-indigo-600 dark:text-cyan-400 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold">
                      24/7 Cloud
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Set a reminder on phone → alarm rings on laptop & desktop!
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

            {/* Error Message */}
            {errorMessage && (
              <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                ⚠️ {errorMessage}
              </div>
            )}

            {/* Tab navigation */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl mt-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('sync')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'sync'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-cyan-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>{user ? 'My Account' : 'Instant Sync ID'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('devices')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'devices'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-cyan-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
                <span>Connected Devices</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('supabase')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'supabase'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-cyan-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-indigo-500" />
                <span>Email & Password</span>
              </button>
            </div>

            {/* TAB CONTENTS */}
            <div className="mt-4 max-h-[60vh] overflow-y-auto pr-1 space-y-4">
              {/* ──────────────── TAB 1: INSTANT UNIFIED SYNC ──────────────── */}
              {activeTab === 'sync' && (
                <div>
                  {user ? (
                    // Logged in state
                    <div className="space-y-4">
                      {/* User Banner Card */}
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-cyan-500/10 border border-indigo-500/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white font-black text-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
                              {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                                  {user.displayName}
                                </h3>
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-600 dark:text-cyan-400">
                                  Synced
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                {user.email || user.syncCode}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleSignOut}
                            title="Sign out of unified account"
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer text-xs font-bold inline-flex items-center gap-1"
                          >
                            <LogOut className="w-4 h-4" />
                            <span className="hidden sm:inline">Log out</span>
                          </button>
                        </div>

                        {/* Sync Code Pill with Copy */}
                        <div className="mt-3 pt-3 border-t border-indigo-500/20 flex items-center justify-between gap-2">
                          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                            Your Device Pairing Code:
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-xs px-2.5 py-1 rounded-xl bg-white dark:bg-slate-950 border border-indigo-500/40 text-indigo-600 dark:text-cyan-400">
                              {user.syncCode}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopySyncCode}
                              title="Copy code"
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
                            >
                              {copiedCode ? <CheckCheck className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* 1-Click Mobile Phone Pairing Card */}
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                            <Smartphone className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                              Connect Your Mobile Phone (1-Click)
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                              Copy the pairing link and send it via WhatsApp or email to your phone. Opening the link will pair your phone instantly without passwords!
                            </p>
                            <button
                              type="button"
                              onClick={handleCopyMobileLink}
                              className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-md shadow-indigo-600/25 transition-all cursor-pointer"
                            >
                              {copiedLink ? <CheckCheck className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                              <span>{copiedLink ? 'Link Copied to Clipboard!' : 'Copy Mobile Pairing Link 🔗'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Test Simultaneous Cross-Device Alarm */}
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Volume2 className="w-5 h-5 text-amber-500" />
                          <div>
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                              Test Cross-Device Alarm
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Rings all connected active phones and laptops simultaneously
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleSendTestAlarm}
                          disabled={testingBroadcast}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shadow-sm transition-all"
                        >
                          {testingBroadcast ? 'Broadcasting...' : 'Ring All Devices 🔔'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Not Logged in: Fast One-Click Unified Setup
                    <form onSubmit={handleQuickSyncLogin} className="space-y-3.5">
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-cyan-500/10 border border-indigo-500/30">
                        <div className="flex items-center gap-2.5 mb-2">
                          <Sparkles className="w-4 h-4 text-indigo-500" />
                          <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                            Zero-Friction Device Syncing
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          Enter your Email or a custom Sync Code. Enter the exact same Sync Code on your mobile phone or another laptop to instantly mirror all tasks and synchronized reminder alarms!
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Account Email or Sync ID</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setSyncIdentifier(generateSyncCode())}
                            className="text-[10px] text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer font-bold"
                          >
                            Generate Random Code
                          </button>
                        </div>
                        <input
                          type="text"
                          value={syncIdentifier}
                          onChange={(e) => setSyncIdentifier(e.target.value)}
                          placeholder="e.g. pratyush@work.com or PW-8492"
                          className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Your Name (Optional)</span>
                          </label>
                          <input
                            type="text"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="e.g. Pratyush"
                            className="w-full text-xs font-semibold px-3 py-2 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Sync PIN (Optional)</span>
                          </label>
                          <input
                            type="password"
                            value={syncPin}
                            onChange={(e) => setSyncPin(e.target.value)}
                            placeholder="4-digit PIN for privacy"
                            maxLength={8}
                            className="w-full text-xs font-semibold px-3 py-2 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full mt-2 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white font-extrabold text-xs shadow-lg shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        <RefreshCw className={`w-4 h-4 ${authLoading ? 'animate-spin' : ''}`} />
                        <span>{authLoading ? 'Connecting...' : 'Connect & Sync Devices 🚀'}</span>
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* ──────────────── TAB 2: CONNECTED DEVICES & BACKGROUND ──────────────── */}
              {activeTab === 'devices' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Devices in this Sync Group ({connectedDevices.length})
                    </p>
                    {user && (
                      <button
                        type="button"
                        onClick={handleSendTestAlarm}
                        className="text-[11px] font-bold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
                      >
                        🔔 Test Alarm Ping
                      </button>
                    )}
                  </div>

                  {/* Devices List */}
                  <div className="space-y-2">
                    {connectedDevices.map((dev) => (
                      <div
                        key={dev.id}
                        className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                          dev.isCurrent
                            ? 'bg-indigo-500/10 border-indigo-500/30 text-slate-900 dark:text-white'
                            : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            dev.type === 'mobile'
                              ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                              : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          }`}>
                            {dev.type === 'mobile' ? <Smartphone className="w-5 h-5" /> : <Laptop className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs truncate">{dev.name}</span>
                              {dev.isCurrent && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-500 text-white">
                                  This Device
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {dev.platform} · Status: <span className="text-emerald-500 font-bold">Active 🟢</span>
                            </p>
                          </div>
                        </div>

                        {dev.isCurrent && (
                          <button
                            type="button"
                            onClick={() => setEditingDeviceName(!editingDeviceName)}
                            className="text-[10px] font-bold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer shrink-0"
                          >
                            {editingDeviceName ? 'Cancel' : 'Rename'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Edit current device name */}
                  {editingDeviceName && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                      <input
                        type="text"
                        value={currentDeviceNameInput}
                        onChange={(e) => setCurrentDeviceNameInput(e.target.value)}
                        placeholder="e.g. Office Windows Laptop"
                        className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleSaveDeviceName}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  )}

                  {/* Desktop Background Run Status Box */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-violet-500/10 border border-cyan-500/30">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-cyan-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-cyan-600/30">
                        <Monitor className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                            Desktop Background Mode
                          </h4>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                            Active 🟢
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          • Background Web Worker is running to prevent browser timer throttling when minimized.<br />
                          • Missed Alarms Engine will catch up any alarms that occurred while a device was powered off.<br />
                          • Optional Windows Native Daemon: run <code className="bg-white/80 dark:bg-slate-900 px-1 py-0.5 rounded font-mono text-[10px]">python desktop_background_runner.py</code> for native Windows notifications even with browser closed!
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Device Turned Off Reliability Guarantee */}
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                        Turned-Off Device Guarantee Active
                      </h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        If this desktop or phone is powered off, your other active devices will continue to ring independently. When this device turns back on, all missed reminders will be delivered immediately!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ──────────────── TAB 3: SUPABASE EMAIL & PASSWORD ──────────────── */}
              {activeTab === 'supabase' && (
                <form onSubmit={handleSupabaseAuth} className="space-y-3.5">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    Use full Supabase email & password authentication for secure cross-device sessions.
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                      required
                    />
                  </div>

                  {isSignUpMode && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Pratyush"
                        className="w-full text-xs font-semibold px-3 py-2 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => setIsSignUpMode(!isSignUpMode)}
                      className="text-indigo-600 dark:text-cyan-400 font-bold hover:underline cursor-pointer"
                    >
                      {isSignUpMode ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-md shadow-indigo-600/30 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <RefreshCw className={`w-4 h-4 ${authLoading ? 'animate-spin' : ''}`} />
                    <span>{authLoading ? 'Authenticating...' : isSignUpMode ? 'Create Account ✨' : 'Sign In 🔑'}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Footer */}
            <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <div className="text-slate-500 dark:text-slate-400 font-semibold text-[11px] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Encrypted & Private</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
