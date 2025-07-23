import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Pause, Check } from "lucide-react";
import type { Task } from "@shared/schema";

interface FocusBannerProps {
  task: Task;
  timeRemaining: string;
  onPause: () => void;
  onComplete: () => void;
}

export function FocusBanner({ task, timeRemaining, onPause, onComplete }: FocusBannerProps) {
  return (
    <motion.div
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -100, opacity: 0 }}
      className="fixed top-4 right-4 z-50 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-3 animate-pulse-glow"
    >
      <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
      <span className="font-medium text-sm">
        FOCUS: {task.title} - {timeRemaining}
      </span>
      <div className="flex space-x-1">
        <Button
          size="sm"
          variant="ghost"
          onClick={onPause}
          className="text-white hover:text-red-200 h-auto p-1"
        >
          <Pause className="w-3 h-3" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={onComplete}
          className="text-white hover:text-red-200 h-auto p-1"
        >
          <Check className="w-3 h-3" />
        </Button>
      </div>
    </motion.div>
  );
}
