# ⏰ Personal Work — Smart Daily Task & Multi-Device Alarm Manager (PWA)

A world-class, full-stack productivity & task reminder application featuring **Unified Multi-Device Login**, real-time cross-device alarm synchronization, **Turned-Off Device Reminder Delivery**, and **Desktop Background Execution** via unthrottled Web Workers and a native Windows daemon.

---

## 🌟 Key Features

### 1. 👥 Unified Login & Multi-Device Synchronization
- **One Account, All Devices**: Sign in with an Account Email, Sync Code, or Supabase Auth.
- **Simultaneous Alarms**: If a reminder is set on a mobile phone, the alarm and notification trigger simultaneously on all connected devices (phones, tablets, and laptops).
- **1-Click Mobile Phone Pairing**: Generate a shareable pairing link or 6-digit sync code (`?sync_account=...`) to link mobile phones in seconds with zero password hassle.
- **Cross-Device Acknowledge Sync**: Dismissing an alarm on your phone automatically silences the alarm on your desktop so you never dismiss twice!
- **Active Connected Devices List**: Real-time presence showing which devices are currently linked and active.
- **Test Alarm Ping**: 1-click broadcast test button to ring all connected devices at once.

### 2. 🛡️ Turned-Off Device Reliability Guarantee
- **Independent Active Device Execution**: If your mobile phone or laptop happens to be turned off, other active devices continue to deliver alarms independently.
- **Missed Reminders Catch-Up**: If a device was completely powered off when an alarm arrived, the moment it turns back on, it automatically detects all uncompleted reminders from earlier today and pops up a dedicated **Missed Reminder Alert** with options to Acknowledge, Snooze, or Start Focus!

### 3. 🖥️ Desktop Background Run Mode
- **Unthrottled Web Worker (`alarmWorker.js`)**: Runs in a dedicated background thread so Chrome/Edge cannot throttle reminder timers when the tab is minimized or hidden.
- **Native Windows Desktop Background Daemon (`desktop_background_runner.py`)**: Runs silently in the Windows system tray / background, delivering native Windows notifications and alert beeps even if the web browser is closed!
- **1-Click Batch Runner (`run_desktop_background.bat`)**: Start the Windows desktop daemon with a single double-click.

### 4. 🎨 Modern Light Mode by Default
- Default theme is set to a crisp, modern Light Mode with tailored HSL palette, soft shadows, and clean borders.
- Dark mode remains accessible at any time via the header theme toggle.

### 5. 🗣️ Talking Voice Alarm (TTS) & Multiple Ringtone Chimes
- Synthesized Web Audio chime ringtones (*Gentle Chime*, *Digital Beep*, *Ascending Melody*, *Cyber Pulse*).
- Hindi, English, and Hinglish Text-to-Speech voice alarms that speak your task name aloud!

---

## 📁 Project Structure

```text
personal-work/
├── desktop_background_runner.py    # Windows Desktop Background Reminder Daemon
├── run_desktop_background.bat      # 1-Click launcher for Windows Background Daemon
├── desktop_runner_config.json      # Background daemon configuration
├── Backend/
│   ├── app.py                      # Flask REST API server (Port 5000)
│   ├── database.py                 # JSON database CRUD controller
│   └── requirements.txt            # Python dependencies (Flask, flask-cors)
├── frontend/                       # ⚛️ React 19 Frontend (Vite)
│   ├── public/
│   │   ├── alarmWorker.js          # Unthrottled Desktop Background Web Worker
│   │   ├── manifest.json           # PWA Web App Manifest
│   │   ├── sw.js                   # Service Worker (Offline Cache & Push)
│   │   └── pwa-icon.svg            # Vector app icon for Home Screen
│   ├── src/
│   │   ├── api.js                  # Hybrid Cloud API + Account Tagging & Cross-Device Sync
│   │   ├── supabaseClient.js       # Supabase Cloud Client with session persistence
│   │   ├── utils/
│   │   │   ├── authService.js      # Unified Auth & Multi-Device Sync Service
│   │   │   ├── alarmEngine.js      # Sound synthesizer, missed alarms & notifications
│   │   │   ├── voiceAlarmEngine.js # Hindi/English voice TTS announcements
│   │   │   ├── offlineStorage.js   # Local persistent storage engine
│   │   │   └── streakEngine.js     # Daily habit streak engine
│   │   └── components/
│   │       ├── Header.jsx          # Header with Unified Login/Sync button & clock
│   │       ├── UnifiedAuthModal.jsx# Multi-Device Login & Device Pairing Modal
│   │       ├── StatsBar.jsx        # 3D metric cards & progress tracking
│   │       ├── TaskInput.jsx       # Voice mic & priority task input
│   │       ├── FilterBar.jsx       # Segmented tabs (All, Today, Active, Done)
│   │       ├── TaskItem.jsx        # Glowing priority cards & alarm badges
│   │       ├── TaskList.jsx        # List container & celebration screen
│   │       ├── FocusModal.jsx      # Pomodoro focus session with Lofi beats
│   │       ├── BottomNav.jsx       # Mobile thumb navigation dock with Sync trigger
│   │       └── SettingsModal.jsx   # Tone picker & backup dialog
├── tasks.json                      # Persistent task storage
└── README.md
```

---

## 🚀 Quick Start

### 1. Start the React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/` (or port shown).

### 2. Run Desktop Background Daemon (Optional)
To receive native Windows reminders even if your web browser is closed:
```bash
python desktop_background_runner.py
# Or double click run_desktop_background.bat
```

### 3. Connect Mobile Phone
1. Click **Login / Sync 📲** in the header.
2. Enter your email or sync code.
3. Click **Copy Mobile Pairing Link 🔗** and open that link on your phone.
4. Your phone and laptop are now linked and will ring together!
