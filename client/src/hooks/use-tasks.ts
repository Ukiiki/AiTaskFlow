import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Task } from "@shared/schema";

// Sample tasks data matching the design reference
const SAMPLE_TASKS: Task[] = [
  {
    id: 1,
    userId: 1,
    title: "Finish quarterly report",
    description: "Complete Q4 business review and financial analysis",
    priority: "high",
    deadline: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    completed: false,
    completedAt: null,
    energyRequired: "high",
    category: "work",
    estimatedMinutes: 45,
    feedbackHistory: [],
    createdAt: new Date(),
  },
  {
    id: 2,
    userId: 1,
    title: "Review design mockups",
    description: "Provide feedback on new UI designs",
    priority: "high",
    deadline: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    completed: false,
    completedAt: null,
    energyRequired: "medium",
    category: "work",
    estimatedMinutes: 30,
    feedbackHistory: [],
    createdAt: new Date(),
  },
  {
    id: 3,
    userId: 1,
    title: "Plan weekend trip",
    description: "Research and book accommodation for next weekend",
    priority: "medium",
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next week
    completed: false,
    completedAt: null,
    energyRequired: "low",
    category: "personal",
    estimatedMinutes: 60,
    feedbackHistory: [],
    createdAt: new Date(),
  },
  {
    id: 4,
    userId: 1,
    title: "Update portfolio website",
    description: "Add recent projects and refresh design",
    priority: "low",
    deadline: null,
    completed: false,
    completedAt: null,
    energyRequired: "medium",
    category: "creative",
    estimatedMinutes: 120,
    feedbackHistory: [],
    createdAt: new Date(),
  },
  {
    id: 5,
    userId: 1,
    title: "Client presentation prep",
    description: "Prepare slides for Friday's client meeting",
    priority: "high",
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // Friday
    completed: false,
    completedAt: null,
    energyRequired: "high",
    category: "work",
    estimatedMinutes: 90,
    feedbackHistory: [],
    createdAt: new Date(),
  },
];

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
