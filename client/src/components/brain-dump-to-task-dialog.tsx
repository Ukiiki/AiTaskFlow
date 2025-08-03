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
        description: "Task details have been suggested based on your content.",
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

  const createTaskMutation = useMutation({
    mutationFn: async () => {
      const deadline = taskData.deadline ? new Date(taskData.deadline).toISOString() : null;
      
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
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/brain-dump"] });
      toast({
        title: "Task Created!",
        description: "Your brain dump item has been converted to a proper task.",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Couldn't create the task. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreateTask = () => {
    if (!taskData.title.trim()) {
      toast({
        title: "Title Required",
        description: "Please enter a task title.",
        variant: "destructive",
      });
      return;
    }
    createTaskMutation.mutate();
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
            <span>Convert to Smart Task</span>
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
                max="480"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            className="border-blue-grotto/30 text-blue-green hover:bg-blue-grotto/10"
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateTask}
            disabled={createTaskMutation.isPending || !taskData.title.trim()}
            className="bg-blue-grotto text-navy hover:bg-blue-green"
          >
            {createTaskMutation.isPending ? "Creating..." : "Create Task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}