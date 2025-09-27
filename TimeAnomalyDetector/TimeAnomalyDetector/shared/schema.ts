import { text, integer, real, sqliteTable } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const timesheets = sqliteTable("timesheets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  empCode: text("emp_code").notNull(),
  projectCode: text("project_code").notNull(),
  date: text("date").notNull(),
  hours: real("hours").notNull(),
});

export const badgeLogs = sqliteTable("badge_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  empCode: text("emp_code").notNull(),
  timestamp: text("timestamp").notNull(),
  action: text("action").notNull(), // 'entry' or 'exit'
});

export const vpnSessions = sqliteTable("vpn_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  empCode: text("emp_code").notNull(),
  connectTime: text("connect_time").notNull(),
  disconnectTime: text("disconnect_time"),
});

export const taskLogs = sqliteTable("task_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  empCode: text("emp_code").notNull(),
  projectCode: text("project_code").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
});

export const anomalies = sqliteTable("anomalies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  empCode: text("emp_code").notNull(),
  projectCode: text("project_code").notNull(),
  date: text("date").notNull(),
  rulesTriggered: text("rules_triggered").notNull(), // JSON array of rule names
  ensembleScore: real("ensemble_score").notNull(),
  explanation: text("explanation").notNull(),
  status: text("status").notNull().default("OPEN"), // OPEN, ACK, ESCALATED, DISMISSED, CONFIRMED
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const reviews = sqliteTable("reviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  anomalyId: integer("anomaly_id").notNull().references(() => anomalies.id),
  action: text("action").notNull(), // ACK, ESCALATE, DISMISS, CONFIRM
  reviewedAt: text("reviewed_at").notNull(),
  notes: text("notes"),
});

// Insert schemas
export const insertTimesheetSchema = createInsertSchema(timesheets).omit({ id: true });
export const insertBadgeLogSchema = createInsertSchema(badgeLogs).omit({ id: true });
export const insertVpnSessionSchema = createInsertSchema(vpnSessions).omit({ id: true });
export const insertTaskLogSchema = createInsertSchema(taskLogs).omit({ id: true });
export const insertAnomalySchema = createInsertSchema(anomalies).omit({ id: true });
export const insertReviewSchema = createInsertSchema(reviews).omit({ id: true });

// Types
export type Timesheet = typeof timesheets.$inferSelect;
export type InsertTimesheet = z.infer<typeof insertTimesheetSchema>;
export type BadgeLog = typeof badgeLogs.$inferSelect;
export type InsertBadgeLog = z.infer<typeof insertBadgeLogSchema>;
export type VpnSession = typeof vpnSessions.$inferSelect;
export type InsertVpnSession = z.infer<typeof insertVpnSessionSchema>;
export type TaskLog = typeof taskLogs.$inferSelect;
export type InsertTaskLog = z.infer<typeof insertTaskLogSchema>;
export type Anomaly = typeof anomalies.$inferSelect;
export type InsertAnomaly = z.infer<typeof insertAnomalySchema>;
export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;

// Validation schemas for CSV upload
export const csvTimesheetSchema = z.object({
  emp_code: z.string(),
  project_code: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hours: z.coerce.number().positive(),
});

export const csvBadgeLogSchema = z.object({
  emp_code: z.string(),
  timestamp: z.string(),
  action: z.enum(["entry", "exit"]),
});

export const csvVpnSessionSchema = z.object({
  emp_code: z.string(),
  connect_time: z.string(),
  disconnect_time: z.string().optional(),
});

export const csvTaskLogSchema = z.object({
  emp_code: z.string(),
  project_code: z.string(),
  start_time: z.string(),
  end_time: z.string(),
});

export type CsvTimesheet = z.infer<typeof csvTimesheetSchema>;
export type CsvBadgeLog = z.infer<typeof csvBadgeLogSchema>;
export type CsvVpnSession = z.infer<typeof csvVpnSessionSchema>;
export type CsvTaskLog = z.infer<typeof csvTaskLogSchema>;
