import { 
  users, 
  tasks, 
  chatMessages, 
  focusSessions, 
  userPreferences,
  type User, 
  type InsertUser,
  type Task,
  type InsertTask,
  type ChatMessage,
  type InsertChatMessage,
  type FocusSession,
  type InsertFocusSession,
  type UserPreferences,
  type InsertUserPreferences
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Task operations
  getTasks(userId: number): Promise<Task[]>;
  getTask(id: number): Promise<Task | undefined>;
  createTask(task: InsertTask & { userId: number }): Promise<Task>;
  updateTask(id: number, updates: Partial<Task>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<boolean>;

  // Chat operations
  getChatMessages(userId: number): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage & { userId: number }): Promise<ChatMessage>;

  // Focus session operations
  getFocusSessions(userId: number): Promise<FocusSession[]>;
  createFocusSession(session: InsertFocusSession & { userId: number }): Promise<FocusSession>;
  updateFocusSession(id: number, updates: Partial<FocusSession>): Promise<FocusSession | undefined>;

  // User preferences
  getUserPreferences(userId: number): Promise<UserPreferences | undefined>;
  updateUserPreferences(userId: number, preferences: Partial<InsertUserPreferences>): Promise<UserPreferences>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private tasks: Map<number, Task>;
  private chatMessages: Map<number, ChatMessage>;
  private focusSessions: Map<number, FocusSession>;
  private userPreferences: Map<number, UserPreferences>;
  private currentId: number;

  constructor() {
    this.users = new Map();
    this.tasks = new Map();
    this.chatMessages = new Map();
    this.focusSessions = new Map();
    this.userPreferences = new Map();
    this.currentId = 1;

    // Initialize with sample data
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Create default user
    const defaultUser: User = {
      id: 1,
      username: "chris",
      password: "password", 
      createdAt: new Date(),
    };
    this.users.set(1, defaultUser);

    // Create sample tasks
    const sampleTasks: Task[] = [
      {
        id: 1,
        userId: 1,
        title: "Finish quarterly report",
        description: "Complete Q4 business review and financial analysis",
        priority: "high",
        deadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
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
        deadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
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
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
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
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        completed: false,
        completedAt: null,
        energyRequired: "high",
        category: "work",
        estimatedMinutes: 90,
        feedbackHistory: [],
        createdAt: new Date(),
      },
    ];

    sampleTasks.forEach(task => this.tasks.set(task.id, task));

    // Create default preferences
    const defaultPreferences: UserPreferences = {
      id: 1,
      userId: 1,
      timerDuration: 45,
      enableNotifications: true,
      enableMorningPlanning: true,
      enableEveningReview: true,
      notificationFrequency: 15,
      aiAggressiveness: "balanced",
    };
    this.userPreferences.set(1, defaultPreferences);

    this.currentId = 6; // Start IDs after sample data
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async getTasks(userId: number): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.userId === userId);
  }

  async getTask(id: number): Promise<Task | undefined> {
    return this.tasks.get(id);
  }

  async createTask(taskData: InsertTask & { userId: number }): Promise<Task> {
    const id = this.currentId++;
    const task: Task = {
      ...taskData,
      id,
      completed: false,
      completedAt: null,
      feedbackHistory: taskData.feedbackHistory || [],
      createdAt: new Date(),

    };
    this.tasks.set(id, task);
    return task;
  }

  async updateTask(id: number, updates: Partial<Task>): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    if (!task) return undefined;

    const updatedTask = { ...task, ...updates };
    this.tasks.set(id, updatedTask);
    return updatedTask;
  }

  async deleteTask(id: number): Promise<boolean> {
    return this.tasks.delete(id);
  }

  async getChatMessages(userId: number): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(message => message.userId === userId)
      .sort((a, b) => new Date(a.createdAt!).getTime() - new Date(b.createdAt!).getTime());
  }

  async createChatMessage(messageData: InsertChatMessage & { userId: number }): Promise<ChatMessage> {
    const id = this.currentId++;
    const message: ChatMessage = {
      ...messageData,
      id,
      createdAt: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async getFocusSessions(userId: number): Promise<FocusSession[]> {
    return Array.from(this.focusSessions.values()).filter(session => session.userId === userId);
  }

  async createFocusSession(sessionData: InsertFocusSession & { userId: number }): Promise<FocusSession> {
    const id = this.currentId++;
    const session: FocusSession = {
      ...sessionData,
      id,
      endedAt: null,
      completedSuccessfully: false,
      durationMinutes: null,
      pausedCount: 0,
      taskId: sessionData.taskId || null,
    };
    this.focusSessions.set(id, session);
    return session;
  }

  async updateFocusSession(id: number, updates: Partial<FocusSession>): Promise<FocusSession | undefined> {
    const session = this.focusSessions.get(id);
    if (!session) return undefined;

    const updatedSession = { ...session, ...updates };
    this.focusSessions.set(id, updatedSession);
    return updatedSession;
  }

  async getUserPreferences(userId: number): Promise<UserPreferences | undefined> {
    return Array.from(this.userPreferences.values()).find(prefs => prefs.userId === userId);
  }

  async updateUserPreferences(userId: number, updates: Partial<InsertUserPreferences>): Promise<UserPreferences> {
    const existing = await this.getUserPreferences(userId);
    
    if (existing) {
      const updated = { ...existing, ...updates };
      this.userPreferences.set(existing.id, updated);
      return updated;
    } else {
      const id = this.currentId++;
      const newPrefs: UserPreferences = {
        id,
        userId,
        timerDuration: 45,
        enableNotifications: true,
        enableMorningPlanning: true,
        enableEveningReview: true,
        notificationFrequency: 15,
        aiAggressiveness: "balanced",
        ...updates,
      };
      this.userPreferences.set(id, newPrefs);
      return newPrefs;
    }
  }
}

import { DatabaseStorage } from "./database";

// Use memory storage for now until database connection is fixed
export const storage = new MemStorage();
