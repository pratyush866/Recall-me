#!/usr/bin/env python3
"""
=============================================================================
Personal Work — Windows Desktop Background Reminder Daemon
=============================================================================
Runs silently in the Windows desktop background.
Syncs with your Unified Account and triggers native Windows notifications
and alarm sounds even when your web browser is closed!

Usage:
  python desktop_background_runner.py
  (or double-click run_desktop_background.bat)
=============================================================================
"""

import os
import sys
import time
import json
import urllib.request
import subprocess
from datetime import datetime

# Default configuration (can be configured in config.json or environment)
CONFIG_FILE = os.path.join(os.path.dirname(__file__), "desktop_runner_config.json")
DEFAULT_SUPABASE_URL = "https://njlhrjfyyueyiqfmdyqy.supabase.co"
DEFAULT_SUPABASE_KEY = "sb_publishable_oZYorcmSZVAYozSeJkCV_g_qlYXLkEF"

already_notified = set()


def load_config():
    config = {
        "supabase_url": DEFAULT_SUPABASE_URL,
        "supabase_key": DEFAULT_SUPABASE_KEY,
        "account_id": "public",
        "check_interval": 10,
        "sound_enabled": True
    }
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                saved = json.load(f)
                config.update(saved)
        except Exception as e:
            print(f"[Warning] Could not load {CONFIG_FILE}: {e}")
    return config


def play_sound():
    try:
        import winsound
        # High-pitch 2-tone pleasant alert
        winsound.Beep(880, 200)
        time.sleep(0.05)
        winsound.Beep(1174, 300)
        time.sleep(0.05)
        winsound.Beep(1318, 400)
    except Exception:
        pass


def show_windows_notification(title, message):
    """
    Triggers native Windows 10/11 toast notification using PowerShell
    """
    try:
        escaped_title = title.replace('"', '`"').replace("'", "''")
        escaped_msg = message.replace('"', '`"').replace("'", "''")
        ps_script = f"""
        [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null
        $template = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
        $textNodes = $template.GetElementsByTagName("text")
        $textNodes.Item(0).AppendChild($template.CreateTextNode("{escaped_title}")) > $null
        $textNodes.Item(1).AppendChild($template.CreateTextNode("{escaped_msg}")) > $null
        $toast = [Windows.UI.Notifications.ToastNotification]::new($template)
        [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier("Personal Work Reminders").Show($toast)
        """
        subprocess.run(["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps_script], check=False)
    except Exception as e:
        print(f"[Notification fallback] {title}: {message}")


def fetch_tasks(config):
    url = f"{config['supabase_url'].rstrip('/')}/rest/v1/tasks?select=*&order=created_at.desc"
    headers = {
        "apikey": config["supabase_key"],
        "Authorization": f"Bearer {config['supabase_key']}",
        "Content-Type": "application/json"
    }

    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                data = json.loads(response.read().decode("utf-8"))
                return data
    except Exception as err:
        # Fallback to local tasks.json if available
        local_tasks_path = os.path.join(os.path.dirname(__file__), "tasks.json")
        if os.path.exists(local_tasks_path):
            try:
                with open(local_tasks_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
    return []


def check_and_fire_reminders(tasks, config):
    now = datetime.now()
    now_time_str = now.strftime("%H:%M")
    today_date_str = now.strftime("%Y-%m-%d")
    now_minutes = now.hour * 60 + now.minute

    target_account = config.get("account_id", "").strip().lower()

    for task in tasks:
        if task.get("completed"):
            continue

        alarm_time = str(task.get("alarm_time", "")).strip()[:5]
        if not alarm_time or ":" not in alarm_time:
            continue

        # Extract account tag from description if present
        desc = task.get("description", "")
        sync_acc = "public"
        ack = None
        if "<!--sync:" in desc:
            try:
                start = desc.index("<!--sync:") + 9
                end = desc.index("-->", start)
                meta = json.loads(desc[start:end])
                sync_acc = str(meta.get("u", "public")).lower()
                ack = meta.get("ack")
            except Exception:
                pass

        # If dismissed on another device, skip
        if ack:
            continue

        # Filter by account if configured and not public
        if target_account and target_account != "public" and sync_acc != "public" and sync_acc != target_account:
            continue

        alarm_date = str(task.get("alarm_date", "")).strip() or str(task.get("due_date", "")).strip() or today_date_str
        task_id = task.get("id") or task.get("task")
        alarm_key = f"{task_id}-{alarm_date}-{alarm_time}"

        if alarm_key in already_notified:
            continue

        if alarm_date == today_date_str:
            try:
                h, m = map(int, alarm_time.split(":"))
                task_minutes = h * 60 + m
            except ValueError:
                continue

            # Check if due now or missed by <= 2 minutes
            diff = now_minutes - task_minutes
            if 0 <= diff <= 2:
                already_notified.add(alarm_key)
                task_name = task.get("task", "Personal Work Reminder")
                priority = task.get("priority", "Normal")
                category = task.get("category", "General")

                print(f"[{datetime.now().strftime('%H:%M:%S')}] ⏰ ALARM FIRED: {task_name}")

                if config.get("sound_enabled", True):
                    play_sound()

                show_windows_notification(
                    f"⏰ Personal Work: {task_name}",
                    f"📁 Category: {category} | Priority: {priority}\nScheduled for {alarm_time}"
                )


def main():
    print("=" * 60)
    print(" Personal Work — Windows Background Reminder Daemon")
    print(" Running in desktop background. Press Ctrl+C to stop.")
    print("=" * 60)

    config = load_config()
    print(f"[Daemon] Connected to: {config['supabase_url']}")
    print(f"[Daemon] Checking reminders every {config['check_interval']} seconds...")

    # Initial test notification to confirm desktop notifications work
    show_windows_notification(
        "Personal Work Desktop Daemon Active",
        "Reminders and alarms will trigger reliably in the Windows background!"
    )

    while True:
        try:
            tasks = fetch_tasks(config)
            if tasks:
                check_and_fire_reminders(tasks, config)
        except Exception as e:
            print(f"[Daemon Error] {e}")

        time.sleep(config.get("check_interval", 10))


if __name__ == "__main__":
    main()
