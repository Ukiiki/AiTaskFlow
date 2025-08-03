import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").notNull().default("medium"), // "low", "medium", "high"
  deadline: timestamp("deadline"),
  completed: boolean("completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  status: text("status").notNull().default("not_started"), // "not_started", "in_progress", "on_hold", "completed"
  color: text("color").default("#189AB4"), // For visual distinction on board
  createdAt: timestamp("created_at").defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  projectId: integer("project_id").references(() => projects.id),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").notNull().default("medium"), // "low", "medium", "high"
  deadline: timestamp("deadline"),
  completed: boolean("completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  energyRequired: text("energy_required").default("medium"), // "low", "medium", "high"
  category: text("category").default("work"), // "work", "personal", "creative"
  estimatedMinutes: integer("estimated_minutes").default(45),
  feedbackHistory: jsonb("feedback_history").default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  role: text("role").notNull(), // "user", "assistant"
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const focusSessions = pgTable("focus_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  taskId: integer("task_id").references(() => tasks.id),
  startedAt: timestamp("started_at").notNull(),
  endedAt: timestamp("ended_at"),
  completedSuccessfully: boolean("completed_successfully").default(false),
  durationMinutes: integer("duration_minutes"),
  pausedCount: integer("paused_count").default(0),
});

export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).unique(),
  timerDuration: integer("timer_duration").default(45), // minutes
  enableNotifications: boolean("enable_notifications").default(true),
  enableMorningPlanning: boolean("enable_morning_planning").default(true),
  enableEveningReview: boolean("enable_evening_review").default(true),
  notificationFrequency: integer("notification_frequency").default(15), // minutes
  aiAggressiveness: text("ai_aggressiveness").default("balanced"), // "gentle", "balanced", "strict"
});

export const brainDumpItems = pgTable("brain_dump_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  content: text("content").notNull(),
  processed: boolean("processed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  userId: true,
  createdAt: true,
  completedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  userId: true,
  createdAt: true,
  completedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  userId: true,
  createdAt: true,
});

export const insertFocusSessionSchema = createInsertSchema(focusSessions).omit({
  id: true,
  userId: true,
  endedAt: true,
  durationMinutes: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  userId: true,
});

export const insertBrainDumpItemSchema = createInsertSchema(brainDumpItems).omit({
  id: true,
  userId: true,
  createdAt: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export type FocusSession = typeof focusSessions.$inferSelect;
export type InsertFocusSession = z.infer<typeof insertFocusSessionSchema>;

export type UserPreferences = typeof userPreferences.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;

export type BrainDumpItem = typeof brainDumpItems.$inferSelect;
export type InsertBrainDumpItem = z.infer<typeof insertBrainDumpItemSchema>;
