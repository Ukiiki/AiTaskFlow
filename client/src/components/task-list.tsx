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

  const upcomingTasks = tasks.filter(task => !task.completed && task.id !== currentTaskId);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-400';
      case 'medium': return 'bg-yellow-400';
      case 'low': return 'bg-blue-green';
      default: return 'bg-blue-green';
    }
  };

  const formatDeadline = (deadline: string | null) => {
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
      <h3 className="text-lg font-semibold text-baby-blue mb-4">Next Up</h3>
      
      <div className="space-y-3">
        {upcomingTasks.slice(0, 4).map((task) => (
          <div
            key={task.id}
            onClick={() => onTaskSelect(task)}
            className="flex items-center justify-between p-3 bg-navy-dark/20 rounded-lg border border-blue-grotto/10 hover:border-blue-green/30 hover:bg-navy-dark/30 transition-all cursor-pointer backdrop-blur-sm"
          >
            <div className="flex items-center space-x-3">
              <div className={`w-2 h-2 rounded-full ${getPriorityColor(task.priority)}`}></div>
              <div>
                <p className="text-baby-blue font-medium text-sm">{task.title}</p>
                <p className="text-blue-green text-xs">{formatDeadline(task.deadline)}</p>
              </div>
            </div>
            <div className="text-xs text-blue-green capitalize">{task.priority}</div>
          </div>
        ))}
        
        {upcomingTasks.length === 0 && (
          <div className="text-center py-8">
            <p className="text-blue-green text-sm">No upcoming tasks</p>
          </div>
        )}
      </div>
      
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
