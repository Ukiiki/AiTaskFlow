import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProjectSchema, insertTaskSchema, insertChatMessageSchema, insertBrainDumpItemSchema } from "@shared/schema";
import { extractTasksFromText, prioritizeTasks } from "./ai-extract";
import { generateSpeech, generateChatResponse } from "./ai-service";
import { createRealtimeVoiceServer } from "./realtime-voice";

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
      
      // Determine if this is a large, complex task
      const isLargeTask = content.length > 200 || 
        content.toLowerCase().includes('project') ||
        content.toLowerCase().includes('build') ||
        content.toLowerCase().includes('implement') ||
        content.toLowerCase().includes('develop') ||
        content.toLowerCase().includes('create') ||
        content.toLowerCase().includes('design');
      
      // Estimate duration based on content and keywords
      let estimatedMinutes = Math.ceil(content.length / 8); // Base estimation
      
      if (isLargeTask) {
        estimatedMinutes = Math.max(estimatedMinutes * 5, 480); // At least 8 hours for large tasks
      } else {
        estimatedMinutes = Math.min(Math.max(estimatedMinutes, 15), 120); // 15min - 2hrs for regular tasks
      }
      
      // Determine priority based on urgency keywords
      let priority: "low" | "medium" | "high" = "medium";
      if (content.toLowerCase().includes('urgent') || content.toLowerCase().includes('asap') || content.toLowerCase().includes('critical')) {
        priority = "high";
      } else if (content.toLowerCase().includes('someday') || content.toLowerCase().includes('maybe') || content.toLowerCase().includes('eventually')) {
        priority = "low";
      }
      
      const suggestion = {
        title: content.length > 60 ? content.substring(0, 60).trim() + "..." : content,
        description: estimatedMinutes > 2880 
          ? `${content}\n\nSOL suggests: This appears to be a large project that should be added to your Project Board and broken into smaller tasks.`
          : isLargeTask 
            ? `${content}\n\nSOL suggests: This appears to be a large task that should be broken into smaller daily chunks of 1-2 hours each.`
            : content,
        priority,
        estimatedMinutes,
        category: "work" as const,
        energyRequired: isLargeTask ? "high" : "medium" as const,
        reasoning: estimatedMinutes > 2880
          ? `This appears to be a complex, multi-week project. I've estimated ${Math.ceil(estimatedMinutes / 60)} hours total (${Math.ceil(estimatedMinutes / 480)} weeks). This should be a Project with smaller tasks underneath.`
          : isLargeTask 
            ? `This appears to be a complex, multi-day task. I've estimated ${Math.ceil(estimatedMinutes / 60)} hours total. Consider breaking this into smaller daily chunks.`
            : `Based on the content complexity and keywords, I've suggested a ${estimatedMinutes}-minute task with ${priority} priority.`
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

  // AI Speech generation endpoint
  app.post("/api/ai/speech", async (req, res) => {
    try {
      const { text, voice = 'alloy' } = req.body;
      
      if (!text) {
        res.status(400).json({ message: "Text is required" });
        return;
      }

      const audioBuffer = await generateSpeech(text, voice);
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length,
      });
      
      res.send(audioBuffer);
    } catch (error) {
      console.error("Speech generation error:", error);
      res.status(500).json({ message: "Failed to generate speech" });
    }
  });

  // AI Chat endpoint
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message) {
        res.status(400).json({ message: "Message is required" });
        return;
      }

      const response = await generateChatResponse(message);
      res.json({ response });
    } catch (error) {
      console.error("Chat response error:", error);
      res.status(500).json({ message: "Failed to generate chat response" });
    }
  });

  const httpServer = createServer(app);
  
  // Initialize realtime voice server
  const realtimeVoice = createRealtimeVoiceServer();
  realtimeVoice.initialize(httpServer);
  
  return httpServer;
}
