import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Zap, Brain } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface BrainDumpToTaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  brainDumpContent: string;
  brainDumpId: number;
}

type ItemType = 'task' | 'project';

interface AITaskSuggestion {
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  estimatedMinutes: number;
  suggestedDeadline?: string;
  category: "work" | "personal" | "creative";
  energyRequired: "low" | "medium" | "high";
  reasoning: string;
}

export function BrainDumpToTaskDialog({ isOpen, onClose, brainDumpContent, brainDumpId }: BrainDumpToTaskDialogProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<AITaskSuggestion | null>(null);
  const [itemType, setItemType] = useState<ItemType>('task');
  const [taskData, setTaskData] = useState({
    title: "",
    description: "",
    priority: "medium" as const,
    deadline: "",
    estimatedMinutes: 45,
    category: "work" as const,
    energyRequired: "medium" as const,
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const analyzeWithSOL = async () => {
    setIsAnalyzing(true);
    try {
      const response = await apiRequest("POST", "/api/chat/analyze-for-task", {
        content: brainDumpContent
      });
      const suggestion = await response.json();
      
      setAiSuggestion(suggestion);
      
      // Auto-detect if this should be a project
      if (suggestion.estimatedMinutes > 2880) { // More than 48 hours = definitely a project
        setItemType('project');
      }
      
      setTaskData({
        title: suggestion.title,
        description: suggestion.description,
        priority: suggestion.priority,
        deadline: suggestion.suggestedDeadline || "",
        estimatedMinutes: suggestion.estimatedMinutes,
        category: suggestion.category,
        energyRequired: suggestion.energyRequired,
      });

      toast({
        title: "SOL Analysis Complete",
        description: suggestion.estimatedMinutes > 2880 
          ? "Large project detected - SOL suggests adding to your Project Board"
          : suggestion.estimatedMinutes > 480 
            ? "Large task detected - SOL suggests breaking this into smaller daily chunks"
            : "Task details have been suggested based on your content.",
      });
    } catch (error) {
      toast({
        title: "Analysis Failed",
        description: "Couldn't analyze the content. You can still create the task manually.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const createItemMutation = useMutation({
    mutationFn: async () => {
      const deadline = taskData.deadline ? new Date(taskData.deadline).toISOString() : null;
      
      if (itemType === 'project') {
        // Create the project
        const projectResponse = await apiRequest("POST", "/api/projects", {
          title: taskData.title,
          description: taskData.description,
          priority: taskData.priority,
          deadline,
        });
        
        // Mark brain dump item as processed
        await apiRequest("PATCH", `/api/brain-dump/${brainDumpId}`, {
          processed: true
        });

        return projectResponse.json();
      } else {
        // Create the task
        const taskResponse = await apiRequest("POST", "/api/tasks", {
          ...taskData,
          deadline,
        });
        
        // Mark brain dump item as processed
        await apiRequest("PATCH", `/api/brain-dump/${brainDumpId}`, {
          processed: true
        });

        return taskResponse.json();
      }
    },
    onSuccess: () => {
      if (itemType === 'project') {
        queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/brain-dump"] });
      toast({
        title: `${itemType === 'project' ? 'Project' : 'Task'} Created!`,
        description: `Your brain dump item has been converted to a ${itemType === 'project' ? 'project on your Project Board' : 'proper task'}.`,
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: `Couldn't create the ${itemType}. Please try again.`,
        variant: "destructive",
      });
    },
  });

  const handleCreateItem = () => {
    if (!taskData.title.trim()) {
      toast({
        title: "Title Required",
        description: `Please enter a ${itemType} title.`,
        variant: "destructive",
      });
      return;
    }
    createItemMutation.mutate();
  };

  // Auto-analyze when dialog opens
  React.useEffect(() => {
    if (isOpen && !aiSuggestion && brainDumpContent) {
      analyzeWithSOL();
    }
  }, [isOpen, brainDumpContent]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-navy border-blue-grotto/30">
        <DialogHeader>
          <DialogTitle className="text-baby-blue flex items-center space-x-2">
            <Brain className="w-5 h-5" />
            <span>Create Task or Project</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Original Content */}
          <div className="p-3 bg-navy-dark/20 rounded-lg border border-blue-grotto/10">
            <Label className="text-blue-green text-xs mb-2 block">Original Brain Dump:</Label>
            <p className="text-baby-blue text-sm leading-relaxed">
              {brainDumpContent}
            </p>
          </div>

          {/* Type Selection */}
          <div className="flex space-x-2 mb-4">
            <Button
              type="button"
              variant={itemType === 'task' ? 'default' : 'outline'}
              onClick={() => setItemType('task')}
              className={itemType === 'task' 
                ? 'bg-blue-grotto text-navy' 
                : 'border-blue-grotto/50 text-blue-grotto hover:bg-blue-grotto/10'
              }
            >
              Create Task
            </Button>
            <Button
              type="button"
              variant={itemType === 'project' ? 'default' : 'outline'}
              onClick={() => setItemType('project')}
              className={itemType === 'project' 
                ? 'bg-purple-500 text-white' 
                : 'border-purple-500/50 text-purple-400 hover:bg-purple-500/10'
              }
            >
              Create Project
            </Button>
          </div>

          {/* SOL Analysis */}
          {isAnalyzing && (
            <div className="p-4 bg-blue-grotto/10 rounded-lg text-center">
              <Zap className="w-6 h-6 text-blue-grotto mx-auto mb-2 animate-pulse" />
              <p className="text-blue-green text-sm">SOL is analyzing your content...</p>
            </div>
          )}

          {aiSuggestion && (
            <div className="p-4 bg-blue-grotto/10 rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <Brain className="w-4 h-4 text-blue-grotto" />
                <span className="text-blue-grotto font-medium text-sm">SOL's Analysis</span>
              </div>
              <p className="text-blue-green text-xs leading-relaxed mb-3">
                {aiSuggestion.reasoning}
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="border-blue-grotto/50 text-blue-grotto">
                  Priority: {aiSuggestion.priority}
                </Badge>
                <Badge variant="outline" className="border-blue-grotto/50 text-blue-grotto">
                  Energy: {aiSuggestion.energyRequired}
                </Badge>
                <Badge variant="outline" className="border-blue-grotto/50 text-blue-grotto">
                  Est: {aiSuggestion.estimatedMinutes}min
                </Badge>
              </div>
            </div>
          )}

          {/* Task Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="title" className="text-blue-green">Task Title</Label>
              <Input
                id="title"
                value={taskData.title}
                onChange={(e) => setTaskData({ ...taskData, title: e.target.value })}
                className="bg-navy border-blue-grotto/50 text-baby-blue"
                placeholder="What needs to be done?"
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="description" className="text-blue-green">Description</Label>
              <Textarea
                id="description"
                value={taskData.description}
                onChange={(e) => setTaskData({ ...taskData, description: e.target.value })}
                className="bg-navy border-blue-grotto/50 text-baby-blue"
                placeholder="Additional details..."
                rows={3}
              />
            </div>

            <div>
              <Label className="text-blue-green">Priority</Label>
              <Select value={taskData.priority} onValueChange={(value: any) => setTaskData({ ...taskData, priority: value })}>
                <SelectTrigger className="bg-navy border-blue-grotto/50 text-baby-blue">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-navy border-blue-grotto/30">
                  <SelectItem value="low">Low Priority</SelectItem>
                  <SelectItem value="medium">Medium Priority</SelectItem>
                  <SelectItem value="high">High Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="deadline" className="text-blue-green">Deadline (optional)</Label>
              <Input
                id="deadline"
                type="date"
                value={taskData.deadline}
                onChange={(e) => setTaskData({ ...taskData, deadline: e.target.value })}
                className="bg-navy border-blue-grotto/50 text-baby-blue"
              />
            </div>

            <div>
              <Label className="text-blue-green">Energy Required</Label>
              <Select value={taskData.energyRequired} onValueChange={(value: any) => setTaskData({ ...taskData, energyRequired: value })}>
                <SelectTrigger className="bg-navy border-blue-grotto/50 text-baby-blue">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-navy border-blue-grotto/30">
                  <SelectItem value="low">Low Energy</SelectItem>
                  <SelectItem value="medium">Medium Energy</SelectItem>
                  <SelectItem value="high">High Energy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="estimatedMinutes" className="text-blue-green">Estimated Duration (minutes)</Label>
              <Input
                id="estimatedMinutes"
                type="number"
                value={taskData.estimatedMinutes}
                onChange={(e) => setTaskData({ ...taskData, estimatedMinutes: parseInt(e.target.value) || 45 })}
                className="bg-navy border-blue-grotto/50 text-baby-blue"
                min="5"
                max="14400"
                placeholder="45 for short tasks, 2880+ for projects"
              />
              <p className="text-xs text-blue-green/70 mt-1">
                Large tasks (480+ min) can be broken into daily chunks by SOL
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex flex-col space-y-2">
          {/* Project Recommendation */}
          {taskData.estimatedMinutes > 2880 && itemType === 'task' && (
            <div className="p-3 bg-purple-400/10 rounded-lg border border-purple-400/30 mb-2">
              <div className="flex items-start space-x-2">
                <div className="w-4 h-4 rounded-full bg-purple-400/20 flex items-center justify-center mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                </div>
                <div className="flex-1">
                  <p className="text-purple-400 text-sm font-medium">Large Project Detected</p>
                  <p className="text-purple-300 text-xs">
                    This is estimated at {Math.ceil(taskData.estimatedMinutes / 60)} hours ({Math.ceil(taskData.estimatedMinutes / 480)} weeks). 
                    SOL recommends creating this as a Project on your board, then breaking it into smaller tasks.
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {/* Large Task Warning */}
          {taskData.estimatedMinutes > 480 && taskData.estimatedMinutes <= 2880 && itemType === 'task' && (
            <div className="p-3 bg-yellow-400/10 rounded-lg border border-yellow-400/30 mb-2">
              <div className="flex items-start space-x-2">
                <div className="w-4 h-4 rounded-full bg-yellow-400/20 flex items-center justify-center mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                </div>
                <div className="flex-1">
                  <p className="text-yellow-400 text-sm font-medium">Large Task Detected</p>
                  <p className="text-yellow-300 text-xs">
                    This task is estimated at {Math.ceil(taskData.estimatedMinutes / 60)} hours. 
                    SOL recommends breaking this into smaller daily chunks of 1-2 hours each for better progress tracking.
                  </p>
                </div>
              </div>
            </div>
          )}
          
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="border-blue-grotto/30 text-blue-green hover:bg-blue-grotto/10"
            >
              Cancel
            </Button>
            
            {itemType === 'project' ? (
              <Button
                onClick={handleCreateItem}
                disabled={createItemMutation.isPending || !taskData.title.trim()}
                className="bg-purple-500 text-white hover:bg-purple-600"
              >
                {createItemMutation.isPending ? "Creating..." : "Add to Project Board"}
              </Button>
            ) : taskData.estimatedMinutes > 480 && taskData.estimatedMinutes <= 2880 ? (
              <>
                <Button
                  onClick={handleCreateItem}
                  disabled={createItemMutation.isPending || !taskData.title.trim()}
                  variant="outline"
                  className="border-yellow-400/50 text-yellow-400 hover:bg-yellow-400/10"
                >
                  {createItemMutation.isPending ? "Creating..." : "Create as Large Task"}
                </Button>
                <Button
                  onClick={async () => {
                    try {
                      // Create the main task
                      const deadline = taskData.deadline ? new Date(taskData.deadline).toISOString() : null;
                      
                      await apiRequest("POST", "/api/tasks", {
                        ...taskData,
                        deadline,
                        description: `${taskData.description}\n\n[PARENT TASK - Break into daily chunks]`,
                        estimatedMinutes: 120, // 2-hour daily chunks
                      });
                      
                      // Create 3 follow-up chunks
                      const totalHours = Math.ceil(taskData.estimatedMinutes / 60);
                      const chunks = Math.ceil(totalHours / 2); // 2-hour chunks
                      
                      for (let i = 1; i < Math.min(chunks, 4); i++) {
                        await apiRequest("POST", "/api/tasks", {
                          title: `${taskData.title} - Day ${i + 1}`,
                          description: `Continue work on: ${taskData.description}`,
                          priority: taskData.priority,
                          deadline: deadline,
                          estimatedMinutes: 120,
                          category: taskData.category,
                          energyRequired: taskData.energyRequired,
                        });
                      }
                      
                      // Mark brain dump as processed
                      await apiRequest("PATCH", `/api/brain-dump/${brainDumpId}`, {
                        processed: true
                      });

                      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
                      queryClient.invalidateQueries({ queryKey: ["/api/brain-dump"] });
                      
                      toast({
                        title: "Smart Breakdown Created!",
                        description: `Created ${Math.min(chunks, 4)} daily task chunks for better progress tracking.`,
                      });
                      onClose();
                    } catch (error) {
                      toast({
                        title: "Creation Failed",
                        description: "Couldn't create task breakdown. Try the single task option.",
                        variant: "destructive",
                      });
                    }
                  }}
                  disabled={createItemMutation.isPending || !taskData.title.trim()}
                  className="bg-blue-grotto text-navy hover:bg-blue-green"
                >
                  Break Into Daily Chunks (Recommended)
                </Button>
              </>
            ) : (
              <Button
                onClick={handleCreateItem}
                disabled={createItemMutation.isPending || !taskData.title.trim()}
                className="bg-blue-grotto text-navy hover:bg-blue-green"
              >
                {createItemMutation.isPending ? "Creating..." : "Create Task"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}