import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Play, Pause, Check } from "lucide-react";
import type { Task } from "@shared/schema";

interface FocusTimerProps {
  currentTask: Task | null;
  timeRemaining: string;
  isRunning: boolean;
  onStart: () => void;
  onPause: () => void;
  onComplete: () => void;
}

export function FocusTimer({ 
  currentTask, 
  timeRemaining, 
  isRunning, 
  onStart, 
  onPause, 
  onComplete 
}: FocusTimerProps) {
  // Calculate percentage for liquid timer
  const totalMinutes = currentTask?.estimatedMinutes || 45;
  const [minutes, seconds] = timeRemaining.split(':').map(Number);
  const remainingMinutes = minutes + seconds / 60;
  const percentage = (remainingMinutes / totalMinutes) * 100;

  return (
    <div className="glass-effect rounded-xl shadow-lg p-6">
      <div className="text-center mb-6">
        <h3 className="text-lg font-semibold text-baby-blue mb-2">Current Focus</h3>
        <p className="text-blue-green text-sm">
          {currentTask?.title || "No task selected"}
        </p>
      </div>
      
      <div className="relative mx-auto w-32 h-32 mb-6">
        <div className="absolute inset-0 bg-navy-dark/30 rounded-full border-2 border-blue-grotto/20 overflow-hidden backdrop-blur-sm">
          <motion.div 
            className="absolute bottom-0 left-0 right-0 liquid-timer rounded-full"
            initial={{ height: "100%" }}
            animate={{ height: `${Math.max(0, percentage)}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-bold text-baby-blue">{timeRemaining}</div>
            <div className="text-xs text-blue-green">remaining</div>
          </div>
        </div>
      </div>
      
      <div className="flex space-x-3">
        {!isRunning ? (
          <Button 
            onClick={onStart}
            disabled={!currentTask}
            className="flex-1 bg-blue-grotto text-navy hover:bg-blue-green"
          >
            <Play className="w-4 h-4 mr-2" />
            Start
          </Button>
        ) : (
          <Button 
            onClick={onPause}
            className="flex-1 bg-blue-grotto text-navy hover:bg-blue-green"
          >
            <Pause className="w-4 h-4 mr-2" />
            Pause
          </Button>
        )}
        <Button 
          onClick={onComplete}
          disabled={!currentTask}
          variant="outline"
          className="flex-1 border-blue-grotto text-blue-green hover:bg-blue-grotto hover:text-navy"
        >
          <Check className="w-4 h-4 mr-2" />
          Complete
        </Button>
      </div>
    </div>
  );
}
