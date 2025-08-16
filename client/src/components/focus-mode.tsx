import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FocusTimer } from "./focus-timer";
import { VoiceCommand } from "./voice-command";
import { BrainDump } from "./brain-dump";
import { X, MessageSquare, Lightbulb } from "lucide-react";
import type { Task } from "@shared/schema";

interface FocusModeProps {
  currentTask: Task | null;
  timeRemaining: string;
  isRunning: boolean;
  onStart: () => void;
  onPause: () => void;
  onComplete: () => void;
  onExit: () => void;
}

export function FocusMode({
  currentTask,
  timeRemaining,
  isRunning,
  onStart,
  onPause,
  onComplete,
  onExit
}: FocusModeProps) {
  const [showSOL, setShowSOL] = useState(false);
  const [showBrainDump, setShowBrainDump] = useState(false);

  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col">
      {/* Minimal Header */}
      <div className="flex justify-between items-center p-4 border-b border-border">
        <h1 className="text-xl font-semibold">Focus Mode</h1>
        <Button onClick={onExit} variant="outline" size="sm">
          <X className="w-4 h-4 mr-2" />
          Exit Focus Mode
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-md w-full space-y-8">
          
          {/* Current Task */}
          {currentTask && (
            <Card className="clean-card">
              <CardContent className="p-6 text-center">
                <h2 className="text-lg font-semibold mb-2">Current Task</h2>
                <p className="text-muted-foreground">{currentTask.title}</p>
                {currentTask.description && (
                  <p className="text-sm text-muted-foreground mt-2">{currentTask.description}</p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Liquid Timer */}
          <div className="flex justify-center">
            <FocusTimer
              currentTask={currentTask}
              timeRemaining={timeRemaining}
              isRunning={isRunning}
              onStart={onStart}
              onPause={onPause}
              onComplete={onComplete}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => setShowSOL(!showSOL)}
              variant={showSOL ? "default" : "outline"}
              size="sm"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              SOL
            </Button>
            <Button
              onClick={() => setShowBrainDump(!showBrainDump)}
              variant={showBrainDump ? "default" : "outline"}
              size="sm"
            >
              <Lightbulb className="w-4 h-4 mr-2" />
              Brain Dump
            </Button>
          </div>

        </div>
      </div>

      {/* SOL Panel */}
      {showSOL && (
        <div className="absolute bottom-0 left-0 right-0 bg-background border-t border-border p-4 max-h-96 overflow-y-auto">
          <div className="max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Chat with SOL</h3>
              <Button onClick={() => setShowSOL(false)} variant="ghost" size="sm">
                <X className="w-4 h-4" />
              </Button>
            </div>
            <VoiceCommand onChat={(message) => {
              console.log('Chat with SOL:', message);
            }} />
          </div>
        </div>
      )}

      {/* Brain Dump Panel */}
      {showBrainDump && (
        <div className="absolute bottom-0 left-0 right-0 bg-background border-t border-border p-4 max-h-96 overflow-y-auto">
          <div className="max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Brain Dump</h3>
              <Button onClick={() => setShowBrainDump(false)} variant="ghost" size="sm">
                <X className="w-4 h-4" />
              </Button>
            </div>
            <BrainDump />
          </div>
        </div>
      )}
    </div>
  );
}