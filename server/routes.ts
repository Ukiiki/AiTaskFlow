import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProjectSchema, insertTaskSchema, insertChatMessageSchema, insertBrainDumpItemSchema } from "@shared/schema";
import { prioritizeTasks } from "./ai-service";
import { extractTasksFromText } from "./ai-extract";

export async function registerRoutes(app: Express): Promise<Server> {
  const DEFAULT_USER_ID = 1; // For demo purposes

  // Project routes
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getProjects(DEFAULT_USER_ID);
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const validatedData = insertProjectSchema.parse(req.body);
      const project = await storage.createProject({
        ...validatedData,
        userId: DEFAULT_USER_ID,
      });
      res.json(project);
    } catch (error) {
      res.status(400).json({ message: "Invalid project data" });
    }
  });

  app.patch("/api/projects/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const project = await storage.updateProject(id, updates);
      
      if (!project) {
        res.status(404).json({ message: "Project not found" });
        return;
      }
      
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: "Failed to update project" });
    }
  });

  app.delete("/api/projects/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteProject(id);
      
      if (!deleted) {
        res.status(404).json({ message: "Project not found" });
        return;
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  // Task routes
  app.get("/api/tasks", async (req, res) => {
    try {
      const tasks = await storage.getTasks(DEFAULT_USER_ID);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", async (req, res) => {
    try {
      const validatedData = insertTaskSchema.parse(req.body);
      const task = await storage.createTask({
        ...validatedData,
        userId: DEFAULT_USER_ID,
      });
      res.json(task);
    } catch (error) {
      res.status(400).json({ message: "Invalid task data" });
    }
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const task = await storage.updateTask(id, updates);
      
      if (!task) {
        res.status(404).json({ message: "Task not found" });
        return;
      }
      
      res.json(task);
    } catch (error) {
      res.status(500).json({ message: "Failed to update task" });
    }
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteTask(id);
      
      if (!deleted) {
        res.status(404).json({ message: "Task not found" });
        return;
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete task" });
    }
  });

  // Chat routes
  app.get("/api/chat/messages", async (req, res) => {
    try {
      const messages = await storage.getChatMessages(DEFAULT_USER_ID);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chat messages" });
    }
  });

  // Brain dump routes
  app.get("/api/brain-dump", async (req, res) => {
    try {
      const items = await storage.getBrainDumpItems(DEFAULT_USER_ID);
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch brain dump items" });
    }
  });

  app.post("/api/brain-dump", async (req, res) => {
    try {
      const validatedData = insertBrainDumpItemSchema.parse(req.body);
      const item = await storage.createBrainDumpItem({
        ...validatedData,
        userId: DEFAULT_USER_ID,
      });
      res.json(item);
    } catch (error) {
      res.status(400).json({ message: "Invalid brain dump data" });
    }
  });

  app.patch("/api/brain-dump/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const item = await storage.updateBrainDumpItem(id, updates);
      
      if (!item) {
        res.status(404).json({ message: "Brain dump item not found" });
        return;
      }
      
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to update brain dump item" });
    }
  });

  app.delete("/api/brain-dump/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteBrainDumpItem(id);
      
      if (!deleted) {
        res.status(404).json({ message: "Brain dump item not found" });
        return;
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete brain dump item" });
    }
  });

  app.post("/api/chat/extract-tasks", async (req, res) => {
    try {
      const { content } = req.body;
      const result = await extractTasksFromText({ content });
      res.json(result);
    } catch (error) {
      console.error("Task extraction error:", error);
      res.status(500).json({ error: "Failed to extract tasks" });
    }
  });

  app.post("/api/chat/analyze-for-task", async (req, res) => {
    try {
      const { content } = req.body;
      // For now, return a simple analysis until we implement the full AI analysis
      const suggestion = {
        title: content.length > 50 ? content.substring(0, 50) + "..." : content,
        description: content,
        priority: "medium" as const,
        estimatedMinutes: Math.min(Math.max(Math.ceil(content.length / 10), 15), 120),
        category: "work" as const,
        energyRequired: "medium" as const,
        reasoning: "Based on the content length and complexity, I've suggested a medium priority task with moderate energy requirements."
      };
      res.json(suggestion);
    } catch (error) {
      console.error("Task analysis error:", error);
      res.status(500).json({ error: "Failed to analyze task" });
    }
  });

  app.post("/api/chat/send", async (req, res) => {
    try {
      const { content } = req.body;
      
      if (!content || typeof content !== 'string') {
        res.status(400).json({ message: "Message content is required" });
        return;
      }

      // Save user message
      const userMessage = await storage.createChatMessage({
        role: "user",
        content,
        userId: DEFAULT_USER_ID,
      });

      // Get tasks for AI context
      const tasks = await storage.getTasks(DEFAULT_USER_ID);
      
      try {
        // Get AI response
        const aiResponse = await prioritizeTasks({
          tasks: tasks.map(task => ({
            id: task.id,
            title: task.title,
            description: task.description || "",
            priority: task.priority,
            deadline: task.deadline?.toISOString(),
            category: task.category || "work",
            estimatedMinutes: task.estimatedMinutes || 45,
          })),
          currentTime: new Date().toISOString(),
          userMessage: content,
        });

        // Save AI response
        const assistantMessage = await storage.createChatMessage({
          role: "assistant",
          content: aiResponse.response,
          userId: DEFAULT_USER_ID,
        });

        res.json({ userMessage, assistantMessage, recommendation: aiResponse.recommendedTask });
      } catch (aiError) {
        console.error('AI service error:', aiError);
        
        // Fallback response
        const fallbackResponse = await storage.createChatMessage({
          role: "assistant",
          content: "I'm having trouble processing your request right now. Based on your task list, I'd recommend focusing on your highest priority items with upcoming deadlines first.",
          userId: DEFAULT_USER_ID,
        });

        res.json({ userMessage, assistantMessage: fallbackResponse });
      }
    } catch (error) {
      console.error('Chat error:', error);
      res.status(500).json({ message: "Failed to process chat message" });
    }
  });

  // Focus session routes
  app.get("/api/focus-sessions", async (req, res) => {
    try {
      const sessions = await storage.getFocusSessions(DEFAULT_USER_ID);
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch focus sessions" });
    }
  });

  app.post("/api/focus-sessions", async (req, res) => {
    try {
      const { taskId } = req.body;
      
      if (!taskId) {
        res.status(400).json({ message: "Task ID is required" });
        return;
      }

      const session = await storage.createFocusSession({
        taskId,
        userId: DEFAULT_USER_ID,
        startedAt: new Date(),
      });
      
      res.json(session);
    } catch (error) {
      res.status(500).json({ message: "Failed to create focus session" });
    }
  });

  app.patch("/api/focus-sessions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const session = await storage.updateFocusSession(id, updates);
      
      if (!session) {
        res.status(404).json({ message: "Focus session not found" });
        return;
      }
      
      res.json(session);
    } catch (error) {
      res.status(500).json({ message: "Failed to update focus session" });
    }
  });

  // User preferences routes
  app.get("/api/preferences", async (req, res) => {
    try {
      const preferences = await storage.getUserPreferences(DEFAULT_USER_ID);
      res.json(preferences);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch preferences" });
    }
  });

  app.patch("/api/preferences", async (req, res) => {
    try {
      const updates = req.body;
      const preferences = await storage.updateUserPreferences(DEFAULT_USER_ID, updates);
      res.json(preferences);
    } catch (error) {
      res.status(500).json({ message: "Failed to update preferences" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
