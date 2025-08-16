import { useState, useEffect, useRef } from "react";

export function useTimer(initialMinutes: number = 45) {
  const [timeLeft, setTimeLeft] = useState(initialMinutes * 60); // in seconds
  const [totalTime] = useState(initialMinutes * 60); // Store original time for percentage calculations
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            // Timer completed - could trigger notification here
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timeLeft]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startTimer = () => setIsRunning(true);
  const pauseTimer = () => setIsRunning(false);
  const resetTimer = (minutes?: number) => {
    setIsRunning(false);
    setTimeLeft((minutes || initialMinutes) * 60);
  };

  return {
    timeRemaining: formatTime(timeLeft),
    timeLeft,
    totalTime,
    isRunning,
    startTimer,
    pauseTimer,
    resetTimer,
  };
}
