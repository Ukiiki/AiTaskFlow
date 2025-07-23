import { useState, useRef } from "react";
import { motion, useDragControls } from "framer-motion";
import { Button } from "@/components/ui/button";
import { X, GripVertical } from "lucide-react";
import type { Task } from "@shared/schema";

interface PictureInPictureTimerProps {
  task: Task;
  timeRemaining: string;
  onClose: () => void;
}

export function PictureInPictureTimer({ task, timeRemaining, onClose }: PictureInPictureTimerProps) {
  const [position, setPosition] = useState({ x: window.innerWidth - 300, y: 100 });
  const dragControls = useDragControls();
  const constraintsRef = useRef(null);

  // Calculate percentage for liquid timer
  const totalMinutes = task.estimatedMinutes || 45;
  const [minutes, seconds] = timeRemaining.split(':').map(Number);
  const remainingMinutes = minutes + seconds / 60;
  const percentage = (remainingMinutes / totalMinutes) * 100;

  return (
    <div ref={constraintsRef} className="fixed inset-0 pointer-events-none z-50">
      <motion.div
        drag
        dragControls={dragControls}
        dragConstraints={constraintsRef}
        dragElastic={0.1}
        initial={{ x: position.x, y: position.y }}
        animate={{ x: position.x, y: position.y }}
        whileDrag={{ scale: 1.05 }}
        className="absolute w-64 h-32 glass-effect rounded-xl shadow-2xl animate-float pointer-events-auto"
        style={{ x: position.x, y: position.y }}
      >
        <div className="p-4 h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-green">CURRENT FOCUS</span>
            <div className="flex items-center space-x-1">
              <button
                onPointerDown={(e) => dragControls.start(e)}
                className="text-baby-blue hover:text-blue-green transition-colors cursor-grab active:cursor-grabbing"
              >
                <GripVertical className="w-3 h-3" />
              </button>
              <Button
                size="sm"
                variant="ghost"
                onClick={onClose}
                className="text-baby-blue hover:text-blue-green h-auto p-1"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative w-16 h-16 bg-navy-dark/30 rounded-lg overflow-hidden backdrop-blur-sm border border-blue-grotto/20">
              <motion.div 
                className="absolute bottom-0 left-0 right-0 liquid-timer"
                initial={{ height: "100%" }}
                animate={{ height: `${Math.max(0, percentage)}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
            <div>
              <div className="text-lg font-semibold text-baby-blue">{timeRemaining}</div>
              <div className="text-xs text-blue-green truncate max-w-[120px]">{task.title}</div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
