import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq, desc } from "drizzle-orm";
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
import type { IStorage } from "./storage";

export class DatabaseStorage implements IStorage {
  private db;

  constructor() {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL environment variable is required");
    }

    const client = postgres(process.env.DATABASE_URL);
    this.db = drizzle(client, { schema: { users, tasks, chatMessages, focusSessions, userPreferences } });
  }

  async getUser(id: number): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await this.db.insert(users).values(user).returning();
    return result[0];
  }

  async getTasks(userId: number): Promise<Task[]> {
    return await this.db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(desc(tasks.createdAt));
  }

  async getTask(id: number): Promise<Task | undefined> {
    const result = await this.db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
    return result[0];
  }

  async createTask(task: InsertTask & { userId: number }): Promise<Task> {
    const result = await this.db.insert(tasks).values(task).returning();
    return result[0];
  }

  async updateTask(id: number, updates: Partial<Task>): Promise<Task | undefined> {
    const result = await this.db.update(tasks).set(updates).where(eq(tasks.id, id)).returning();
    return result[0];
  }

  async deleteTask(id: number): Promise<boolean> {
    const result = await this.db.delete(tasks).where(eq(tasks.id, id));
    return result.length > 0;
  }

  async getChatMessages(userId: number): Promise<ChatMessage[]> {
    return await this.db.select().from(chatMessages).where(eq(chatMessages.userId, userId)).orderBy(chatMessages.createdAt);
  }

  async createChatMessage(message: InsertChatMessage & { userId: number }): Promise<ChatMessage> {
    const result = await this.db.insert(chatMessages).values(message).returning();
    return result[0];
  }

  async getFocusSessions(userId: number): Promise<FocusSession[]> {
    return await this.db.select().from(focusSessions).where(eq(focusSessions.userId, userId)).orderBy(desc(focusSessions.startedAt));
  }

  async createFocusSession(session: InsertFocusSession & { userId: number }): Promise<FocusSession> {
    const result = await this.db.insert(focusSessions).values(session).returning();
    return result[0];
  }

  async updateFocusSession(id: number, updates: Partial<FocusSession>): Promise<FocusSession | undefined> {
    const result = await this.db.update(focusSessions).set(updates).where(eq(focusSessions.id, id)).returning();
    return result[0];
  }

  async getUserPreferences(userId: number): Promise<UserPreferences | undefined> {
    const result = await this.db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
    return result[0];
  }

  async updateUserPreferences(userId: number, preferences: Partial<InsertUserPreferences>): Promise<UserPreferences> {
    const existing = await this.getUserPreferences(userId);
    
    if (existing) {
      const result = await this.db.update(userPreferences).set(preferences).where(eq(userPreferences.userId, userId)).returning();
      return result[0];
    } else {
      const result = await this.db.insert(userPreferences).values({ userId, ...preferences }).returning();
      return result[0];
    }
  }
}