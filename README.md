# ⏰ Recall-me — Smart Daily Task & Alarm Manager (PWA)

A world-class, modern, full-stack productivity & task reminder application combining a **Python Flask API** backend with an **Offline-First React (Vite + Tailwind CSS + Framer Motion)** Progressive Web App (PWA).

Never forget an important daily task again — with exact time-based audio alarms, mobile home-screen installation, voice dictation, and habit streaks.

---

## 🌟 Key Features

- 🔔 **Time-Based Sound Alarms**: Set exact alarm times and dates. Plays synthesized Web Audio chime alarms even if in another tab.
- 🎵 **4 Custom Alarm Tones**: Choose between *Gentle Chime*, *Digital Alarm Beep*, *Ascending Melody*, and *Cyber Pulse*.
- 📲 **PWA Phone Installation**: Install directly onto Android, iPhone (iOS Safari), and PC as a native standalone app.
- 📱 **Offline-First Independent Storage**: Operates 100% on phones even when the laptop/Flask server is turned off! Automatically syncs when server reconnects.
- 🎙️ **Voice Microphone Input**: Dictate tasks by speaking in Hindi or English using real-time Web Speech recognition.
- 🌟 **"Aaj Ka Kaam" (Today's Focus Mode)**: Dedicated filter to isolate only tasks and alarms scheduled for today.
- 🔥 **Daily Habit Streak System**: Tracks consecutive days of completing goals to keep you motivated.
- 🎨 **Cosmic Glassmorphism UI**: Deep obsidian dark mode, ambient mesh glows, neon priority indicators, and celebratory confetti.
- 💾 **Data Backup & Restore**: One-click JSON export and import to transfer or backup tasks anytime.

---

## 📁 Project Structure

```text
Recall-me/
├── Backend/
│   ├── app.py             # Flask REST API server (Port 5000)
│   ├── database.py        # JSON database CRUD controller
│   └── requirements.txt   # Python dependencies (Flask, flask-cors)
├── frontend/              # ⚛️ React 19 Frontend (Vite)
│   ├── public/
│   │   ├── manifest.json  # PWA Web App Manifest
│   │   ├── sw.js          # Service Worker (Offline Cache & Push)
│   │   └── pwa-icon.svg   # Vector app icon for Home Screen
│   ├── src/
│   │   ├── api.js         # Hybrid API (Server + Offline Fallback)
│   │   ├── utils/
│   │   │   ├── alarmEngine.js     # Sound synthesizer & notification checker
│   │   │   ├── offlineStorage.js  # Local persistent storage engine
│   │   │   └── streakEngine.js    # Daily habit streak engine
│   │   └── components/
│   │       ├── Header.jsx         # Header with live clock & streak
│   │       ├── StatsBar.jsx       # 4 3D glass metric cards & progress
│   │       ├── TaskInput.jsx      # Voice mic & priority task input
│   │       ├── FilterBar.jsx      # Segmented tabs (All, Today, Active, Done)
│   │       ├── TaskItem.jsx       # Glowing priority cards & alarm badges
│   │       ├── TaskList.jsx       # List container & celebration screen
│   │       ├── BottomNav.jsx      # Mobile thumb navigation dock
│   │       ├── InstallModal.jsx   # Mobile install guide dialog
│   │       └── SettingsModal.jsx  # Tone picker & backup dialog
├── tasks.json             # Persistent task storage
└── README.md
```

---

## 🚀 Quick Start

### 1. Backend (Python Flask)
```bash
pip install -r Backend/requirements.txt
python Backend/app.py
```
Backend runs at `http://127.0.0.1:5000/`.

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5174/` (and on local Wi-Fi for phones).

---

## 📱 Mobile Phone Installation
Open `http://<your-local-ip>:5174/` on your phone (Chrome on Android, Safari on iPhone) and select **"Add to Home Screen"** or **"Install App"**.
