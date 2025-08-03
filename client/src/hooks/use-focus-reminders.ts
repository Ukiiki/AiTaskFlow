import { useState, useEffect, useCallback } from "react";
import { useTextToSpeech } from "./use-text-to-speech";
import type { Task } from "@shared/schema";

interface FocusReminderSettings {
  enabled: boolean;
  intervalMinutes: number;
  customMessage?: string;
  aggressiveness: 'gentle' | 'moderate' | 'firm';
}

const DEFAULT_SETTINGS: FocusReminderSettings = {
  enabled: true,
  intervalMinutes: 15,
  aggressiveness: 'moderate'
};

const REMINDER_MESSAGES = {
  gentle: [
    "Hey, just checking in - are you still working on {task}?",
    "Friendly reminder to stay focused on {task}",
    "How's progress on {task} going?",
  ],
  moderate: [
    "Hey, are you working on {task}? You should be working on this right now.",
    "Focus check - make sure you're working on {task}",
    "Time to refocus on {task} if you haven't already",
  ],
  firm: [
    "Hey! You need to be working on {task} right now. Stay focused!",
    "Stop what you're doing and get back to {task}",
    "Focus! {task} needs your attention immediately",
  ]
};

export function useFocusReminders() {
  const [settings, setSettings] = useState<FocusReminderSettings>(DEFAULT_SETTINGS);
  const [currentTask, setCurrentTask] = useState<Task | null>(null);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [reminderInterval, setReminderInterval] = useState<NodeJS.Timeout | null>(null);
  const { speak, isSupported } = useTextToSpeech();

  const getRandomMessage = useCallback((task: Task) => {
    const messages = REMINDER_MESSAGES[settings.aggressiveness];
    const randomMessage = messages[Math.floor(Math.random() * messages.length)];
    return randomMessage.replace('{task}', task.title);
  }, [settings.aggressiveness]);

  const triggerReminder = useCallback((task: Task, customMessage?: string) => {
    if (!isSupported) return;
    
    const message = customMessage || getRandomMessage(task);
    speak(message);
    
    // Visual notification as well
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Focus Reminder', {
        body: message,
        icon: '/favicon.ico'
      });
    }
  }, [isSupported, speak, getRandomMessage]);

  const startReminders = useCallback((task: Task) => {
    if (!settings.enabled || !task) return;
    
    setCurrentTask(task);
    setIsTimerActive(true);

    // Clear any existing interval
    if (reminderInterval) {
      clearInterval(reminderInterval);
    }

    // Set up recurring reminders
    const interval = setInterval(() => {
      triggerReminder(task);
    }, settings.intervalMinutes * 60 * 1000);

    setReminderInterval(interval);
  }, [settings, reminderInterval, triggerReminder]);

  const stopReminders = useCallback(() => {
    setIsTimerActive(false);
    setCurrentTask(null);
    
    if (reminderInterval) {
      clearInterval(reminderInterval);
      setReminderInterval(null);
    }
  }, [reminderInterval]);

  const sendCustomReminder = useCallback((message: string) => {
    if (currentTask && isSupported) {
      speak(message);
    }
  }, [currentTask, isSupported, speak]);

  // Request notification permission on first load
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reminderInterval) {
        clearInterval(reminderInterval);
      }
    };
  }, [reminderInterval]);

  return {
    settings,
    setSettings,
    currentTask,
    isTimerActive,
    startReminders,
    stopReminders,
    triggerReminder,
    sendCustomReminder,
    isSupported
  };
}