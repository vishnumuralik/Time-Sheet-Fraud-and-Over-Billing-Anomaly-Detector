import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import type { 
  Timesheet, 
  InsertTimesheet,
  BadgeLog,
  InsertBadgeLog,
  VpnSession,
  InsertVpnSession,
  TaskLog,
  InsertTaskLog,
  Anomaly,
  InsertAnomaly,
  Review,
  InsertReview
} from "@shared/schema";

const DB_PATH = './data/anomaly_detector.db';

// Ensure data directory exists
const dataDir = dirname(DB_PATH);
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

// Initialize SQLite database
const db = new Database(DB_PATH);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON');

// Create tables
const createTables = () => {
  // Timesheets table
  db.exec(`
    CREATE TABLE IF NOT EXISTS timesheets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emp_code TEXT NOT NULL,
      project_code TEXT NOT NULL,
      date TEXT NOT NULL,
      hours REAL NOT NULL,
      UNIQUE(emp_code, project_code, date)
    )
  `);

  // Badge logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS badge_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emp_code TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      action TEXT NOT NULL CHECK (action IN ('entry', 'exit'))
    )
  `);

  // VPN sessions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS vpn_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emp_code TEXT NOT NULL,
      connect_time TEXT NOT NULL,
      disconnect_time TEXT
    )
  `);

  // Task logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS task_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emp_code TEXT NOT NULL,
      project_code TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL
    )
  `);

  // Anomalies table
  db.exec(`
    CREATE TABLE IF NOT EXISTS anomalies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      emp_code TEXT NOT NULL,
      project_code TEXT NOT NULL,
      date TEXT NOT NULL,
      rules_triggered TEXT NOT NULL,
      ensemble_score REAL NOT NULL,
      explanation TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACK', 'ESCALATED', 'DISMISSED', 'CONFIRMED')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // Reviews table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      anomaly_id INTEGER NOT NULL,
      action TEXT NOT NULL CHECK (action IN ('ACK', 'ESCALATE', 'DISMISS', 'CONFIRM')),
      reviewed_at TEXT NOT NULL,
      notes TEXT,
      FOREIGN KEY (anomaly_id) REFERENCES anomalies (id)
    )
  `);

  console.log('Database tables initialized');
};

// Initialize tables on startup
createTables();

export class DatabaseService {
  // Timesheet operations
  insertTimesheets(timesheets: InsertTimesheet[]): Timesheet[] {
    const insertStmt = db.prepare(`
      INSERT OR REPLACE INTO timesheets (emp_code, project_code, date, hours)
      VALUES (?, ?, ?, ?)
    `);

    const selectStmt = db.prepare(`
      SELECT * FROM timesheets WHERE emp_code = ? AND project_code = ? AND date = ?
    `);

    const results: Timesheet[] = [];
    
    const transaction = db.transaction(() => {
      for (const timesheet of timesheets) {
        insertStmt.run(timesheet.empCode, timesheet.projectCode, timesheet.date, timesheet.hours);
        const inserted = selectStmt.get(timesheet.empCode, timesheet.projectCode, timesheet.date) as Timesheet;
        results.push(inserted);
      }
    });

    transaction();
    return results;
  }

  getTimesheetsByDate(date: string): Timesheet[] {
    const stmt = db.prepare('SELECT * FROM timesheets WHERE date = ?');
    return stmt.all(date) as Timesheet[];
  }

  getTimesheetsByEmployeeAndDate(empCode: string, date: string): Timesheet[] {
    const stmt = db.prepare('SELECT * FROM timesheets WHERE emp_code = ? AND date = ?');
    return stmt.all(empCode, date) as Timesheet[];
  }

  // Badge log operations
  insertBadgeLogs(badgeLogs: InsertBadgeLog[]): BadgeLog[] {
    const insertStmt = db.prepare(`
      INSERT INTO badge_logs (emp_code, timestamp, action)
      VALUES (?, ?, ?)
    `);

    const results: BadgeLog[] = [];
    
    const transaction = db.transaction(() => {
      for (const badgeLog of badgeLogs) {
        const result = insertStmt.run(badgeLog.empCode, badgeLog.timestamp, badgeLog.action);
        results.push({
          id: result.lastInsertRowid as number,
          ...badgeLog
        });
      }
    });

    transaction();
    return results;
  }

  getBadgeLogsByDate(date: string): BadgeLog[] {
    const stmt = db.prepare('SELECT * FROM badge_logs WHERE timestamp LIKE ? ORDER BY timestamp');
    return stmt.all(`${date}%`) as BadgeLog[];
  }

  getBadgeLogsByEmployeeAndDate(empCode: string, date: string): BadgeLog[] {
    const stmt = db.prepare('SELECT * FROM badge_logs WHERE emp_code = ? AND timestamp LIKE ? ORDER BY timestamp');
    return stmt.all(empCode, `${date}%`) as BadgeLog[];
  }

  // VPN session operations
  insertVpnSessions(vpnSessions: InsertVpnSession[]): VpnSession[] {
    const insertStmt = db.prepare(`
      INSERT INTO vpn_sessions (emp_code, connect_time, disconnect_time)
      VALUES (?, ?, ?)
    `);

    const results: VpnSession[] = [];
    
    const transaction = db.transaction(() => {
      for (const vpnSession of vpnSessions) {
        const result = insertStmt.run(vpnSession.empCode, vpnSession.connectTime, vpnSession.disconnectTime || null);
        results.push({
          id: result.lastInsertRowid as number,
          ...vpnSession,
          disconnectTime: vpnSession.disconnectTime || null
        });
      }
    });

    transaction();
    return results;
  }

  getVpnSessionsByDate(date: string): VpnSession[] {
    const stmt = db.prepare('SELECT * FROM vpn_sessions WHERE connect_time LIKE ? ORDER BY connect_time');
    return stmt.all(`${date}%`) as VpnSession[];
  }

  getVpnSessionsByEmployeeAndDate(empCode: string, date: string): VpnSession[] {
    const stmt = db.prepare('SELECT * FROM vpn_sessions WHERE emp_code = ? AND connect_time LIKE ? ORDER BY connect_time');
    return stmt.all(empCode, `${date}%`) as VpnSession[];
  }

  // Task log operations
  insertTaskLogs(taskLogs: InsertTaskLog[]): TaskLog[] {
    const insertStmt = db.prepare(`
      INSERT INTO task_logs (emp_code, project_code, start_time, end_time)
      VALUES (?, ?, ?, ?)
    `);

    const results: TaskLog[] = [];
    
    const transaction = db.transaction(() => {
      for (const taskLog of taskLogs) {
        const result = insertStmt.run(taskLog.empCode, taskLog.projectCode, taskLog.startTime, taskLog.endTime);
        results.push({
          id: result.lastInsertRowid as number,
          ...taskLog
        });
      }
    });

    transaction();
    return results;
  }

  getTaskLogsByDate(date: string): TaskLog[] {
    const stmt = db.prepare('SELECT * FROM task_logs WHERE start_time LIKE ? ORDER BY start_time');
    return stmt.all(`${date}%`) as TaskLog[];
  }

  getTaskLogsByEmployeeAndDate(empCode: string, date: string): TaskLog[] {
    const stmt = db.prepare('SELECT * FROM task_logs WHERE emp_code = ? AND start_time LIKE ? ORDER BY start_time');
    return stmt.all(empCode, `${date}%`) as TaskLog[];
  }

  // Anomaly operations
  insertAnomaly(anomaly: InsertAnomaly): Anomaly {
    const stmt = db.prepare(`
      INSERT INTO anomalies (emp_code, project_code, date, rules_triggered, ensemble_score, explanation, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      anomaly.empCode,
      anomaly.projectCode,
      anomaly.date,
      anomaly.rulesTriggered,
      anomaly.ensembleScore,
      anomaly.explanation,
      anomaly.status,
      anomaly.createdAt,
      anomaly.updatedAt
    );

    const selectStmt = db.prepare('SELECT * FROM anomalies WHERE id = ?');
    return selectStmt.get(result.lastInsertRowid) as Anomaly;
  }

  getAnomalies(filters?: {
    status?: string;
    empCode?: string;
    projectCode?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Anomaly[] {
    let query = 'SELECT * FROM anomalies WHERE 1=1';
    const params: any[] = [];

    if (filters?.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters?.empCode) {
      query += ' AND emp_code = ?';
      params.push(filters.empCode);
    }

    if (filters?.projectCode) {
      query += ' AND project_code = ?';
      params.push(filters.projectCode);
    }

    if (filters?.dateFrom) {
      query += ' AND date >= ?';
      params.push(filters.dateFrom);
    }

    if (filters?.dateTo) {
      query += ' AND date <= ?';
      params.push(filters.dateTo);
    }

    query += ' ORDER BY created_at DESC';

    const stmt = db.prepare(query);
    return stmt.all(...params) as Anomaly[];
  }

  getAnomalyById(id: number): Anomaly | undefined {
    const stmt = db.prepare('SELECT * FROM anomalies WHERE id = ?');
    return stmt.get(id) as Anomaly | undefined;
  }

  updateAnomalyStatus(id: number, status: string): void {
    const stmt = db.prepare('UPDATE anomalies SET status = ?, updated_at = ? WHERE id = ?');
    stmt.run(status, new Date().toISOString(), id);
  }

  // Review operations
  insertReview(review: InsertReview): Review {
    const stmt = db.prepare(`
      INSERT INTO reviews (anomaly_id, action, reviewed_at, notes)
      VALUES (?, ?, ?, ?)
    `);
    
    const result = stmt.run(review.anomalyId, review.action, review.reviewedAt, review.notes || null);

    const selectStmt = db.prepare('SELECT * FROM reviews WHERE id = ?');
    return selectStmt.get(result.lastInsertRowid) as Review;
  }

  getReviewsByAnomalyId(anomalyId: number): Review[] {
    const stmt = db.prepare('SELECT * FROM reviews WHERE anomaly_id = ? ORDER BY reviewed_at DESC');
    return stmt.all(anomalyId) as Review[];
  }

  // Stats operations
  getAnomalyStats(): {
    total: number;
    open: number;
    acknowledged: number;
    escalated: number;
    dismissed: number;
    confirmed: number;
  } {
    const stmt = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) as open,
        SUM(CASE WHEN status = 'ACK' THEN 1 ELSE 0 END) as acknowledged,
        SUM(CASE WHEN status = 'ESCALATED' THEN 1 ELSE 0 END) as escalated,
        SUM(CASE WHEN status = 'DISMISSED' THEN 1 ELSE 0 END) as dismissed,
        SUM(CASE WHEN status = 'CONFIRMED' THEN 1 ELSE 0 END) as confirmed
      FROM anomalies
    `);
    
    const result = stmt.get() as any;
    return {
      total: result.total || 0,
      open: result.open || 0,
      acknowledged: result.acknowledged || 0,
      escalated: result.escalated || 0,
      dismissed: result.dismissed || 0,
      confirmed: result.confirmed || 0,
    };
  }

  getDataCounts(): {
    timesheets: number;
    badgeLogs: number;
    vpnSessions: number;
    taskLogs: number;
  } {
    const timesheetsStmt = db.prepare('SELECT COUNT(*) as count FROM timesheets');
    const badgeLogsStmt = db.prepare('SELECT COUNT(*) as count FROM badge_logs');
    const vpnSessionsStmt = db.prepare('SELECT COUNT(*) as count FROM vpn_sessions');
    const taskLogsStmt = db.prepare('SELECT COUNT(*) as count FROM task_logs');

    return {
      timesheets: (timesheetsStmt.get() as any).count,
      badgeLogs: (badgeLogsStmt.get() as any).count,
      vpnSessions: (vpnSessionsStmt.get() as any).count,
      taskLogs: (taskLogsStmt.get() as any).count,
    };
  }

  // Utility methods
  clearAllData(): void {
    const transaction = db.transaction(() => {
      db.exec('DELETE FROM reviews');
      db.exec('DELETE FROM anomalies');
      db.exec('DELETE FROM task_logs');
      db.exec('DELETE FROM vpn_sessions');
      db.exec('DELETE FROM badge_logs');
      db.exec('DELETE FROM timesheets');
    });
    
    transaction();
  }

  close(): void {
    db.close();
  }
}

export const databaseService = new DatabaseService();
