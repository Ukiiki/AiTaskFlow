import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import type { Task } from "@shared/schema";

interface TaskListProps {
  tasks: Task[];
  onTaskSelect: (task: Task) => void;
  currentTaskId?: number;
}

export function TaskList({ tasks, onTaskSelect, currentTaskId }: TaskListProps) {
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "medium",
    category: "work",
    estimatedMinutes: 45,
  });

  // Intelligent task sorting based on urgency, priority, and time context
  const sortTasksIntelligently = (tasks: Task[]) => {
    const now = new Date();
    const currentHour = now.getHours();
    
    return [...tasks].sort((a, b) => {
      // 1. High priority tasks with approaching deadlines come first
      const aUrgent = isUrgent(a);
      const bUrgent = isUrgent(b);
      if (aUrgent && !bUrgent) return -1;
      if (!aUrgent && bUrgent) return 1;
      
      // 2. Sort by deadline proximity (null deadlines go to end)
      if (a.deadline && b.deadline) {
        const aDays = Math.ceil((new Date(a.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const bDays = Math.ceil((new Date(b.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (aDays !== bDays) return aDays - bDays;
      }
      if (a.deadline && !b.deadline) return -1;
      if (!a.deadline && b.deadline) return 1;
      
      // 3. Consider energy requirements vs time of day
      const energyScore = (task: Task) => {
        if (currentHour >= 9 && currentHour <= 12) {
          // Morning: high energy gets priority
          return task.energyRequired === 'high' ? 3 : task.energyRequired === 'medium' ? 2 : 1;
        } else if (currentHour >= 13 && currentHour <= 16) {
          // Afternoon: medium energy optimal
          return task.energyRequired === 'medium' ? 3 : task.energyRequired === 'high' ? 2 : 1;
        } else {
          // Evening: low energy preferred
          return task.energyRequired === 'low' ? 3 : task.energyRequired === 'medium' ? 2 : 1;
        }
      };
      
      const aEnergyScore = energyScore(a);
      const bEnergyScore = energyScore(b);
      if (aEnergyScore !== bEnergyScore) return bEnergyScore - aEnergyScore;
      
      // 4. Priority level
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder];
      const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder];
      if (aPriority !== bPriority) return bPriority - aPriority;
      
      // 5. Shorter tasks first (productivity boost)
      return (a.estimatedMinutes || 0) - (b.estimatedMinutes || 0);
    });
  };

  const isUrgent = (task: Task) => {
    if (!task.deadline) return task.priority === 'high';
    const deadline = new Date(task.deadline);
    const now = new Date();
    const hoursUntilDeadline = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
    return hoursUntilDeadline <= 24 || task.priority === 'high';
  };

  const upcomingTasks = sortTasksIntelligently(
    tasks.filter(task => !task.completed && task.id !== currentTaskId)
  );

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-400';
      case 'medium': return 'bg-yellow-400';
      case 'low': return 'bg-blue-green';
      default: return 'bg-blue-green';
    }
  };

  const formatDeadline = (deadline: string | Date | null) => {
    if (!deadline) return "No deadline";
    const date = new Date(deadline);
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (date.toDateString() === now.toDateString()) return "Due: Today";
    if (date.toDateString() === tomorrow.toDateString()) return "Due: Tomorrow";
    return `Due: ${date.toLocaleDateString()}`;
  };

  const handleAddTask = () => {
    // This would normally make an API call
    console.log("Adding task:", newTask);
    setIsAddingTask(false);
    setNewTask({
      title: "",
      description: "",
      priority: "medium",
      category: "work",
      estimatedMinutes: 45,
    });
  };

  return (
    <div className="glass-effect rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-baby-blue">Smart Queue</h3>
        <div className="text-xs text-blue-green/70">
          AI-sorted by urgency & energy ({new Date().getHours() >= 9 && new Date().getHours() <= 12 ? 'Morning: High Energy' : new Date().getHours() >= 13 && new Date().getHours() <= 16 ? 'Afternoon: Medium Energy' : 'Evening: Low Energy'})
        </div>
      </div>
      
      <div className="space-y-3">
        {upcomingTasks.slice(0, 4).map((task, index) => {
          const urgent = isUrgent(task);
          return (
            <div
              key={task.id}
              onClick={() => onTaskSelect(task)}
              className={`relative flex items-center justify-between p-3 rounded-lg border transition-all cursor-pointer backdrop-blur-sm ${
                urgent 
                  ? 'bg-red-400/10 border-red-400/30 hover:border-red-400/50 animate-pulse' 
                  : 'bg-navy-dark/20 border-blue-grotto/10 hover:border-blue-green/30 hover:bg-navy-dark/30'
              }`}
            >
              {index === 0 && (
                <div className="absolute -left-1 top-0 bottom-0 w-1 bg-blue-grotto rounded-r"></div>
              )}
              <div className="flex items-center space-x-3">
                <div className={`w-2 h-2 rounded-full ${getPriorityColor(task.priority)} ${urgent ? 'animate-pulse' : ''}`}></div>
                <div>
                  <h4 className="text-baby-blue font-medium text-sm">{task.title}</h4>
                  <div className="flex items-center space-x-2">
                    <p className="text-blue-green text-xs">{formatDeadline(task.deadline)}</p>
                    {urgent && <span className="text-red-400 text-xs">🔥 URGENT</span>}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-baby-blue text-xs font-mono">{task.estimatedMinutes || 0}m</p>
                <p className="text-blue-green text-xs capitalize">{task.energyRequired}</p>
              </div>
            </div>
          );
        })}
        
        {upcomingTasks.length === 0 && (
          <div className="text-center py-8">
            <p className="text-blue-green text-sm">No upcoming tasks</p>
          </div>
        )}
      </div>
      
      {/* Add Task Dialog */}
      <Dialog open={isAddingTask} onOpenChange={setIsAddingTask}>
        <DialogTrigger asChild>
          <Button 
            variant="outline"
            className="w-full mt-4 border-blue-grotto/30 text-blue-green hover:bg-blue-grotto/10"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New Task
          </Button>
        </DialogTrigger>
        <DialogContent className="bg-navy-light border-blue-grotto/30">
          <DialogHeader>
            <DialogTitle className="text-baby-blue">Add New Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Task title"
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              className="bg-navy border-blue-grotto/50 text-baby-blue"
            />
            <Textarea
              placeholder="Description (optional)"
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              className="bg-navy border-blue-grotto/50 text-baby-blue"
            />
            <div className="grid grid-cols-2 gap-4">
              <Select value={newTask.priority} onValueChange={(value) => setNewTask({ ...newTask, priority: value })}>
                <SelectTrigger className="bg-navy border-blue-grotto/50 text-baby-blue">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-navy border-blue-grotto/30">
                  <SelectItem value="low">Low Priority</SelectItem>
                  <SelectItem value="medium">Medium Priority</SelectItem>
                  <SelectItem value="high">High Priority</SelectItem>
                </SelectContent>
              </Select>
              <Select value={newTask.category} onValueChange={(value) => setNewTask({ ...newTask, category: value })}>
                <SelectTrigger className="bg-navy border-blue-grotto/50 text-baby-blue">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-navy border-blue-grotto/30">
                  <SelectItem value="work">Work</SelectItem>
                  <SelectItem value="personal">Personal</SelectItem>
                  <SelectItem value="creative">Creative</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex space-x-3">
              <Button 
                onClick={handleAddTask}
                className="flex-1 bg-blue-grotto text-navy hover:bg-blue-green"
                disabled={!newTask.title.trim()}
              >
                Add Task
              </Button>
              <Button 
                variant="outline"
                onClick={() => setIsAddingTask(false)}
                className="border-blue-grotto/30 text-blue-green"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
