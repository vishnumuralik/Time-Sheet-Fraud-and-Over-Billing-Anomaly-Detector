import { 
  type Timesheet, 
  type InsertTimesheet,
  type BadgeLog,
  type InsertBadgeLog,
  type VpnSession,
  type InsertVpnSession,
  type TaskLog,
  type InsertTaskLog,
  type Anomaly,
  type InsertAnomaly,
  type Review,
  type InsertReview
} from "@shared/schema";

export interface IStorage {
  // Timesheet operations
  insertTimesheets(timesheets: InsertTimesheet[]): Promise<void>;
  getTimesheetsByDate(date: string): Promise<Timesheet[]>;
  getTimesheetsByEmployeeAndDate(empCode: string, date: string): Promise<Timesheet[]>;
  
  // Badge log operations
  insertBadgeLogs(badgeLogs: InsertBadgeLog[]): Promise<void>;
  getBadgeLogsByDate(date: string): Promise<BadgeLog[]>;
  getBadgeLogsByEmployeeAndDate(empCode: string, date: string): Promise<BadgeLog[]>;
  
  // VPN session operations
  insertVpnSessions(vpnSessions: InsertVpnSession[]): Promise<void>;
  getVpnSessionsByDate(date: string): Promise<VpnSession[]>;
  getVpnSessionsByEmployeeAndDate(empCode: string, date: string): Promise<VpnSession[]>;
  
  // Task log operations
  insertTaskLogs(taskLogs: InsertTaskLog[]): Promise<void>;
  getTaskLogsByDate(date: string): Promise<TaskLog[]>;
  getTaskLogsByEmployeeAndDate(empCode: string, date: string): Promise<TaskLog[]>;
  
  // Anomaly operations
  insertAnomaly(anomaly: InsertAnomaly): Promise<Anomaly>;
  getAnomalies(filters?: {
    status?: string;
    empCode?: string;
    projectCode?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<Anomaly[]>;
  getAnomalyById(id: number): Promise<Anomaly | undefined>;
  updateAnomalyStatus(id: number, status: string): Promise<void>;
  
  // Review operations
  insertReview(review: InsertReview): Promise<Review>;
  getReviewsByAnomalyId(anomalyId: number): Promise<Review[]>;
  
  // Stats operations
  getAnomalyStats(): Promise<{
    total: number;
    open: number;
    acknowledged: number;
    escalated: number;
    dismissed: number;
    confirmed: number;
  }>;
  
  getDataCounts(): Promise<{
    timesheets: number;
    badgeLogs: number;
    vpnSessions: number;
    taskLogs: number;
  }>;
}

export class MemStorage implements IStorage {
  private timesheets: Map<string, Timesheet> = new Map();
  private badgeLogs: Map<string, BadgeLog> = new Map();
  private vpnSessions: Map<string, VpnSession> = new Map();
  private taskLogs: Map<string, TaskLog> = new Map();
  private anomalies: Map<number, Anomaly> = new Map();
  private reviews: Map<string, Review> = new Map();
  private nextId = 1;

  async insertTimesheets(timesheets: InsertTimesheet[]): Promise<void> {
    for (const timesheet of timesheets) {
      const id = this.nextId++;
      const key = `${timesheet.empCode}-${timesheet.projectCode}-${timesheet.date}`;
      this.timesheets.set(key, { id, ...timesheet });
    }
  }

  async getTimesheetsByDate(date: string): Promise<Timesheet[]> {
    return Array.from(this.timesheets.values()).filter(t => t.date === date);
  }

  async getTimesheetsByEmployeeAndDate(empCode: string, date: string): Promise<Timesheet[]> {
    return Array.from(this.timesheets.values()).filter(t => t.empCode === empCode && t.date === date);
  }

  async insertBadgeLogs(badgeLogs: InsertBadgeLog[]): Promise<void> {
    for (const badgeLog of badgeLogs) {
      const id = this.nextId++;
      const key = `${badgeLog.empCode}-${badgeLog.timestamp}`;
      this.badgeLogs.set(key, { id, ...badgeLog });
    }
  }

  async getBadgeLogsByDate(date: string): Promise<BadgeLog[]> {
    return Array.from(this.badgeLogs.values()).filter(b => b.timestamp.startsWith(date));
  }

  async getBadgeLogsByEmployeeAndDate(empCode: string, date: string): Promise<BadgeLog[]> {
    return Array.from(this.badgeLogs.values()).filter(b => 
      b.empCode === empCode && b.timestamp.startsWith(date)
    );
  }

  async insertVpnSessions(vpnSessions: InsertVpnSession[]): Promise<void> {
    for (const vpnSession of vpnSessions) {
      const id = this.nextId++;
      const key = `${vpnSession.empCode}-${vpnSession.connectTime}`;
      this.vpnSessions.set(key, { id, ...vpnSession, disconnectTime: vpnSession.disconnectTime || null });
    }
  }

  async getVpnSessionsByDate(date: string): Promise<VpnSession[]> {
    return Array.from(this.vpnSessions.values()).filter(v => v.connectTime.startsWith(date));
  }

  async getVpnSessionsByEmployeeAndDate(empCode: string, date: string): Promise<VpnSession[]> {
    return Array.from(this.vpnSessions.values()).filter(v => 
      v.empCode === empCode && v.connectTime.startsWith(date)
    );
  }

  async insertTaskLogs(taskLogs: InsertTaskLog[]): Promise<void> {
    for (const taskLog of taskLogs) {
      const id = this.nextId++;
      const key = `${taskLog.empCode}-${taskLog.projectCode}-${taskLog.startTime}`;
      this.taskLogs.set(key, { id, ...taskLog });
    }
  }

  async getTaskLogsByDate(date: string): Promise<TaskLog[]> {
    return Array.from(this.taskLogs.values()).filter(t => t.startTime.startsWith(date));
  }

  async getTaskLogsByEmployeeAndDate(empCode: string, date: string): Promise<TaskLog[]> {
    return Array.from(this.taskLogs.values()).filter(t => 
      t.empCode === empCode && t.startTime.startsWith(date)
    );
  }

  async insertAnomaly(anomaly: InsertAnomaly): Promise<Anomaly> {
    const id = this.nextId++;
    const newAnomaly = { id, ...anomaly, status: anomaly.status || "OPEN" };
    this.anomalies.set(id, newAnomaly);
    return newAnomaly;
  }

  async getAnomalies(filters?: {
    status?: string;
    empCode?: string;
    projectCode?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<Anomaly[]> {
    let result = Array.from(this.anomalies.values());
    
    if (filters?.status) {
      result = result.filter(a => a.status === filters.status);
    }
    if (filters?.empCode) {
      result = result.filter(a => a.empCode === filters.empCode);
    }
    if (filters?.projectCode) {
      result = result.filter(a => a.projectCode === filters.projectCode);
    }
    if (filters?.dateFrom) {
      result = result.filter(a => a.date >= filters.dateFrom!);
    }
    if (filters?.dateTo) {
      result = result.filter(a => a.date <= filters.dateTo!);
    }
    
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getAnomalyById(id: number): Promise<Anomaly | undefined> {
    return this.anomalies.get(id);
  }

  async updateAnomalyStatus(id: number, status: string): Promise<void> {
    const anomaly = this.anomalies.get(id);
    if (anomaly) {
      anomaly.status = status;
      anomaly.updatedAt = new Date().toISOString();
    }
  }

  async insertReview(review: InsertReview): Promise<Review> {
    const id = this.nextId++;
    const newReview = { id, ...review, notes: review.notes || null };
    this.reviews.set(`${review.anomalyId}-${id}`, newReview);
    return newReview;
  }

  async getReviewsByAnomalyId(anomalyId: number): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(r => r.anomalyId === anomalyId);
  }

  async getAnomalyStats(): Promise<{
    total: number;
    open: number;
    acknowledged: number;
    escalated: number;
    dismissed: number;
    confirmed: number;
  }> {
    const anomalies = Array.from(this.anomalies.values());
    return {
      total: anomalies.length,
      open: anomalies.filter(a => a.status === "OPEN").length,
      acknowledged: anomalies.filter(a => a.status === "ACK").length,
      escalated: anomalies.filter(a => a.status === "ESCALATED").length,
      dismissed: anomalies.filter(a => a.status === "DISMISSED").length,
      confirmed: anomalies.filter(a => a.status === "CONFIRMED").length,
    };
  }

  async getDataCounts(): Promise<{
    timesheets: number;
    badgeLogs: number;
    vpnSessions: number;
    taskLogs: number;
  }> {
    return {
      timesheets: this.timesheets.size,
      badgeLogs: this.badgeLogs.size,
      vpnSessions: this.vpnSessions.size,
      taskLogs: this.taskLogs.size,
    };
  }
}

export const storage = new MemStorage();
