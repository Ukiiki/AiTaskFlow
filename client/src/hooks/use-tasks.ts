import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Task } from "@shared/schema";

// Remove sample data - use real API data only

export function useTasks() {
  const [currentTask, setCurrentTask] = useState<Task | null>(null);
  const queryClient = useQueryClient();

  // Fetch tasks from API
  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  // Complete task mutation
  const completeTaskMutation = useMutation({
    mutationFn: async (taskId: number) => {
      return apiRequest("PATCH", `/api/tasks/${taskId}`, {
        completed: true,
        completedAt: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setCurrentTask(null); // Clear current task after completion
    },
  });

  const completeTask = (taskId: number) => {
    completeTaskMutation.mutate(taskId);
  };

  return {
    tasks,
    currentTask,
    setCurrentTask,
    completeTask,
    isCompletingTask: completeTaskMutation.isPending,
  };
}
