import { useState, useEffect } from "react";
import { AIChatInterface } from "@/components/ai-chat";
import { FocusTimer } from "@/components/focus-timer";
import { PictureInPictureTimer } from "@/components/picture-in-picture-timer";
import { PictureInPictureProjectBoard } from "@/components/picture-in-picture-project-board";
import { FocusBanner } from "@/components/focus-banner";
import { TaskList } from "@/components/task-list";
import { StatsSection } from "@/components/stats-section";
import { ProjectBoard } from "@/components/project-board";
import { VoiceCommand } from "@/components/voice-command";
import { VoiceSettings } from "@/components/voice-settings";
import { FocusReminderPanel } from "@/components/focus-reminder-panel";
import { BrainDump } from "@/components/brain-dump";
import { FocusMode } from "@/components/focus-mode";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Keyboard, Volume2, Target, Monitor } from "lucide-react";
import { useTasks } from "@/hooks/use-tasks";
import { useTimer } from "@/hooks/use-timer";
import { useFocusReminders } from "@/hooks/use-focus-reminders";

export default function Dashboard() {
  const [showPiP, setShowPiP] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [showProjectPiP, setShowProjectPiP] = useState(false);
  const [showFocusMode, setShowFocusMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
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

  // Focus Mode takes over the entire screen
  if (showFocusMode) {
    return (
      <FocusMode
        currentTask={currentTask}
        timeRemaining={timeRemaining}
        isRunning={isRunning}
        onStart={startTimer}
        onPause={pauseTimer}
        onComplete={() => {
          if (currentTask) {
            completeTask(currentTask.id);
          }
          resetTimer();
        }}
        onExit={() => setShowFocusMode(false)}
      />
    );
  }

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

      {/* Clean Header Bar */}
      <div className="fixed top-0 left-0 right-0 bg-background border-b border-border px-4 py-2 flex items-center justify-between z-40 backdrop-blur-sm bg-background/95">
        <div className="flex items-center space-x-3">
          <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center">
            <span className="text-xs font-medium">S</span>
          </div>
          <span className="text-sm font-medium">SOL Focus Assistant</span>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-muted-foreground">{currentTask?.title || "No active task"}</span>
          <ThemeToggle />
          <span className="font-mono text-sm">{timeRemaining}</span>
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

      {/* Picture-in-Picture Project Board */}
      {showProjectPiP && (
        <PictureInPictureProjectBoard 
          onClose={() => setShowProjectPiP(false)}
        />
      )}

      <div className="pt-16 min-h-screen">
        <div className="max-w-7xl mx-auto p-6">
          
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold">Good afternoon, Chris</h1>
              <p className="text-muted-foreground mt-1">Ready to tackle your priorities?</p>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                onClick={() => setShowVoice(!showVoice)}
              >
                <Volume2 className="w-4 h-4 mr-2" />
                SOL
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  console.log('Opening project board...');
                  setShowProjectPiP(true);
                }}
              >
                <Monitor className="w-4 h-4 mr-2" />
                Project Board
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  console.log('Opening settings...');
                  setShowSettings(!showSettings);
                }}
              >
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>
              <Button 
                onClick={() => {
                  console.log('Entering focus mode...');
                  setShowFocusMode(true);
                }}
                variant="outline"
              >
                <Target className="w-4 h-4 mr-2" />
                Focus Mode
              </Button>
            </div>
          </div>

          {/* SOL Assistant Panel */}
          {showVoice && (
            <div className="mb-8 clean-card p-6">
              <h3 className="text-lg font-semibold mb-4">SOL - Your AI Assistant</h3>
              <VoiceCommand onChat={(message) => {
                console.log('Chat with SOL:', message);
              }} />
            </div>
          )}

          {/* Settings Panel */}
          {showSettings && (
            <div className="mb-8 clean-card p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Settings</h3>
                <Button onClick={() => setShowSettings(false)} variant="ghost" size="sm">
                  <span className="text-xl">×</span>
                </Button>
              </div>
              <Tabs defaultValue="voice" className="w-full">
                <TabsList className="mb-6">
                  <TabsTrigger value="voice">Voice Settings</TabsTrigger>
                  <TabsTrigger value="reminders">SOL Reminders</TabsTrigger>
                </TabsList>
                
                <TabsContent value="voice">
                  <VoiceSettings />
                </TabsContent>
                
                <TabsContent value="reminders">
                  <FocusReminderPanel />
                </TabsContent>
              </Tabs>
            </div>
          )}

          {/* Main Content */}
          <Tabs defaultValue="dashboard" className="w-full">
            <TabsList className="mb-8">
              <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
              <TabsTrigger value="projects">Project Board</TabsTrigger>
              <TabsTrigger value="braindump">Brain Dump</TabsTrigger>
              <TabsTrigger value="reminders">SOL Reminders</TabsTrigger>
              <TabsTrigger value="voice-settings">Voice Settings</TabsTrigger>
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

            <TabsContent value="voice-settings">
              <VoiceSettings />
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
