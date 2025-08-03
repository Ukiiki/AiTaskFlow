import { useState, useEffect } from "react";
import { AIChatInterface } from "@/components/ai-chat";
import { FocusTimer } from "@/components/focus-timer";
import { PictureInPictureTimer } from "@/components/picture-in-picture-timer";
import { FocusBanner } from "@/components/focus-banner";
import { TaskList } from "@/components/task-list";
import { StatsSection } from "@/components/stats-section";
import { ProjectBoard } from "@/components/project-board";
import { VoiceCommand } from "@/components/voice-command";
import { FocusReminderPanel } from "@/components/focus-reminder-panel";
import { BrainDump } from "@/components/brain-dump";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Keyboard, Mic } from "lucide-react";
import { useTasks } from "@/hooks/use-tasks";
import { useTimer } from "@/hooks/use-timer";
import { useFocusReminders } from "@/hooks/use-focus-reminders";

export default function Dashboard() {
  const [showPiP, setShowPiP] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const { tasks, currentTask, setCurrentTask, completeTask } = useTasks();
  const { timeRemaining, isRunning, startTimer, pauseTimer, resetTimer } = useTimer();
  const { startReminders, stopReminders } = useFocusReminders();

  // Global hotkey handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey && e.shiftKey && e.code === 'KeyF') {
        e.preventDefault();
        console.log('Global hotkey triggered: Cmd+Shift+F');
        // Toggle main window visibility (would be handled by Tauri in production)
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const completedTasksToday = tasks.filter(task => 
    task.completed && 
    task.completedAt && 
    new Date(task.completedAt).toDateString() === new Date().toDateString()
  ).length;

  const totalFocusTime = "3h 24m"; // This would be calculated from focus sessions
  const productivityScore = Math.min(100, Math.round((completedTasksToday / Math.max(1, tasks.length)) * 100));

  return (
    <>
      {/* Focus Banner */}
      {currentTask && isRunning && (
        <FocusBanner 
          task={currentTask} 
          timeRemaining={timeRemaining}
          onPause={pauseTimer}
          onComplete={() => {
            if (currentTask) {
              completeTask(currentTask.id);
            }
            resetTimer();
          }}
        />
      )}

      {/* Menu Bar Simulation */}
      <div className="fixed top-0 left-0 right-0 bg-navy-dark border-b border-navy-light px-4 py-2 flex items-center justify-between z-40">
        <div className="flex items-center space-x-3">
          <div className="w-6 h-6 bg-blue-grotto rounded-full flex items-center justify-center">
            <span className="text-navy text-xs">🧠</span>
          </div>
          <span className="text-sm font-medium text-baby-blue">FocusFlow</span>
        </div>
        <div className="flex items-center space-x-4 text-sm">
          <span className="text-blue-green">{currentTask?.title || "No active task"}</span>
          <span className="font-mono text-baby-blue">{timeRemaining}</span>
          <button 
            className="text-baby-blue hover:text-blue-green transition-colors"
            onClick={() => setShowPiP(!showPiP)}
          >
            ⧉
          </button>
        </div>
      </div>

      {/* Picture-in-Picture Timer */}
      {showPiP && currentTask && (
        <PictureInPictureTimer 
          task={currentTask}
          timeRemaining={timeRemaining}
          onClose={() => setShowPiP(false)}
        />
      )}

      <div className="pt-16 min-h-screen">
        <div className="max-w-7xl mx-auto p-6">
          
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-baby-blue">Good afternoon, Chris</h1>
              <p className="text-blue-green mt-1">Ready to tackle your priorities?</p>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                onClick={() => setShowVoice(!showVoice)}
                className="glass-effect border-blue-grotto/30 text-blue-green hover:bg-blue-grotto/20"
              >
                <Mic className="w-4 h-4 mr-2" />
                Voice
              </Button>
              <Button variant="outline" className="glass-effect border-blue-grotto/30 text-blue-green hover:bg-blue-grotto/20">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>
              <Button className="bg-blue-grotto text-navy hover:bg-blue-green">
                <Keyboard className="w-4 h-4 mr-2" />
                ⌘⇧F
              </Button>
            </div>
          </div>

          {/* Voice Command Panel */}
          {showVoice && (
            <div className="mb-8 glass-effect rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-baby-blue mb-4">Voice Commands</h3>
              
              {/* Browser Permissions Check */}
              <div className="mb-4 p-4 bg-yellow-400/10 rounded-lg border border-yellow-400/30">
                <div className="flex items-start space-x-3">
                  <div className="w-5 h-5 rounded-full bg-yellow-400/20 flex items-center justify-center mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                  </div>
                  <div className="flex-1">
                    <p className="text-yellow-400 text-sm font-medium mb-2">Browser Microphone Permission Required</p>
                    <p className="text-yellow-300 text-xs mb-3">
                      When you click "Enable Wake Word", your browser will ask for microphone permission. 
                      Click "Allow" to use voice commands.
                    </p>
                    <div className="text-xs text-yellow-200">
                      <strong>Alternative:</strong> Use Wispr Flow for voice input in any text field (works immediately without permissions)
                    </div>
                  </div>
                </div>
              </div>

              <VoiceCommand onChat={(message) => {
                // This would integrate with the AI chat
                console.log('Voice chat:', message);
              }} />
              
              {/* Quick Reference */}
              <div className="mt-4 p-3 bg-blue-grotto/10 rounded-lg">
                <p className="text-sm text-blue-green mb-2">
                  <strong>Voice Commands:</strong>
                </p>
                <ul className="text-xs text-blue-green space-y-1">
                  <li>• "Hey Flow, add task: Call dentist high priority"</li>
                  <li>• "Flow Flow, create project: Website redesign due next week"</li>
                  <li>• "Hey Flow, what should I work on next?"</li>
                </ul>
              </div>
            </div>
          )}

          {/* Main Content */}
          <Tabs defaultValue="dashboard" className="w-full">
            <TabsList className="glass-effect border-blue-grotto/30 mb-8">
              <TabsTrigger value="dashboard" className="data-[state=active]:bg-blue-grotto/20">Dashboard</TabsTrigger>
              <TabsTrigger value="projects" className="data-[state=active]:bg-blue-grotto/20">Project Board</TabsTrigger>
              <TabsTrigger value="braindump" className="data-[state=active]:bg-blue-grotto/20">Brain Dump</TabsTrigger>
              <TabsTrigger value="reminders" className="data-[state=active]:bg-blue-grotto/20">SOL Reminders</TabsTrigger>
            </TabsList>
            
            <TabsContent value="dashboard">
              {/* Top Priority: Timer Always Visible */}
              <div className="mb-8">
                <FocusTimer 
                  currentTask={currentTask}
                  timeRemaining={timeRemaining}
                  isRunning={isRunning}
                  onStart={() => {
                    startTimer();
                    if (currentTask) {
                      startReminders(currentTask);
                    }
                  }}
                  onPause={() => {
                    pauseTimer();
                    stopReminders();
                  }}
                  onComplete={() => {
                    if (currentTask) {
                      completeTask(currentTask.id);
                    }
                    resetTimer();
                    stopReminders();
                  }}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* AI Chat Interface */}
                <div className="lg:col-span-2">
                  <AIChatInterface 
                    tasks={tasks}
                    onTaskSelected={setCurrentTask}
                    onStartTimer={startTimer}
                  />
                </div>

                {/* Tasks - Intelligently Sorted */}
                <div className="space-y-6">
                  <TaskList 
                    tasks={tasks}
                    onTaskSelect={setCurrentTask}
                    currentTaskId={currentTask?.id}
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="projects">
              <ProjectBoard />
            </TabsContent>

            <TabsContent value="braindump">
              <BrainDump />
            </TabsContent>

            <TabsContent value="reminders">
              <FocusReminderPanel />
            </TabsContent>
          </Tabs>

          {/* Stats & Insights */}
          <StatsSection 
            focusTime={totalFocusTime}
            completedTasks={completedTasksToday}
            productivityScore={productivityScore}
          />

          {/* Notifications Panel */}
          <div className="mt-8 glass-effect rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-baby-blue mb-4">Smart Notifications</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-navy-dark/10 rounded-lg backdrop-blur-sm">
                <div className="flex items-center space-x-3">
                  <span className="text-blue-green">🔔</span>
                  <span className="text-baby-blue text-sm">15-minute check-in reminders</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" defaultChecked className="sr-only peer" />
                  <div className="w-11 h-6 bg-navy-dark/50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-grotto"></div>
                </label>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-navy-dark/10 rounded-lg backdrop-blur-sm">
                <div className="flex items-center space-x-3">
                  <span className="text-blue-green">☀️</span>
                  <span className="text-baby-blue text-sm">Morning planning prompt (9 AM)</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" defaultChecked className="sr-only peer" />
                  <div className="w-11 h-6 bg-navy-dark/50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-grotto"></div>
                </label>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-navy-dark/10 rounded-lg backdrop-blur-sm">
                <div className="flex items-center space-x-3">
                  <span className="text-blue-green">🌙</span>
                  <span className="text-baby-blue text-sm">End-of-day review (6 PM)</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" />
                  <div className="w-11 h-6 bg-navy-dark/50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-grotto"></div>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
