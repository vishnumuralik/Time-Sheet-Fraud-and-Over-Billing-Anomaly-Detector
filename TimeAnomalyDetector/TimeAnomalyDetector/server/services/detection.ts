import { storage } from "../storage";
import type { Timesheet, BadgeLog, VpnSession, TaskLog, InsertAnomaly } from "@shared/schema";

interface EmployeeProjectDayFeatures {
  empCode: string;
  projectCode: string;
  date: string;
  tsHours: number;
  onsiteMinutes: number;
  vpnMinutes: number;
  taskMinutes: number;
  nightMinutes: number;
  isWeekend: boolean;
  missingEvidence: boolean;
}

export class AnomalyDetectionService {
  private readonly ensembleThreshold = parseFloat(process.env.ENSEMBLE_THRESHOLD || "0.75");

  async detectAnomaliesForDate(date: string): Promise<void> {
    console.log(`Starting anomaly detection for date: ${date}`);
    
    // Get all data for the date
    const timesheets = await storage.getTimesheetsByDate(date);
    const badgeLogs = await storage.getBadgeLogsByDate(date);
    const vpnSessions = await storage.getVpnSessionsByDate(date);
    const taskLogs = await storage.getTaskLogsByDate(date);

    // Build features for each employee-project-day combination
    const features = this.buildFeatures(timesheets, badgeLogs, vpnSessions, taskLogs, date);

    // Apply detection rules and create anomalies
    for (const feature of features) {
      const results = await this.applyRules(feature);
      
      if (results.rulesTriggered.length > 0) {
        const ensembleScore = results.rulesTriggered.length > 0 ? 1.0 : 0.0;
        
        if (ensembleScore >= this.ensembleThreshold) {
          const explanation = this.generateExplanation(feature, results.rulesTriggered);
          
          const anomaly: InsertAnomaly = {
            empCode: feature.empCode,
            projectCode: feature.projectCode,
            date: feature.date,
            rulesTriggered: JSON.stringify(results.rulesTriggered),
            ensembleScore,
            explanation,
            status: "OPEN",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          await storage.insertAnomaly(anomaly);
          console.log(`Created anomaly for ${feature.empCode} on ${feature.date}: ${results.rulesTriggered.join(", ")}`);
        }
      }
    }
  }

  private buildFeatures(
    timesheets: Timesheet[],
    badgeLogs: BadgeLog[],
    vpnSessions: VpnSession[],
    taskLogs: TaskLog[],
    date: string
  ): EmployeeProjectDayFeatures[] {
    const features: EmployeeProjectDayFeatures[] = [];
    
    // Group timesheets by employee-project
    const timesheetGroups = new Map<string, Timesheet[]>();
    for (const ts of timesheets) {
      const key = `${ts.empCode}-${ts.projectCode}`;
      if (!timesheetGroups.has(key)) {
        timesheetGroups.set(key, []);
      }
      timesheetGroups.get(key)!.push(ts);
    }

    for (const [key, tsGroup] of Array.from(timesheetGroups.entries())) {
      const [empCode, projectCode] = key.split("-");
      const tsHours = tsGroup.reduce((sum: number, ts: any) => sum + ts.hours, 0);
      
      // Calculate evidence metrics
      const empBadgeLogs = badgeLogs.filter(b => b.empCode === empCode);
      const empVpnSessions = vpnSessions.filter(v => v.empCode === empCode);
      const empTaskLogs = taskLogs.filter(t => t.empCode === empCode);
      
      const onsiteMinutes = this.calculateOnsiteMinutes(empBadgeLogs, date);
      const vpnMinutes = this.calculateVpnMinutes(empVpnSessions, date);
      const taskMinutes = this.calculateTaskMinutes(empTaskLogs, date);
      const nightMinutes = this.calculateNightMinutes([...empBadgeLogs, ...empVpnSessions, ...empTaskLogs], date);
      
      const isWeekend = this.isWeekend(date);
      const missingEvidence = onsiteMinutes === 0 && vpnMinutes === 0 && taskMinutes === 0;

      features.push({
        empCode,
        projectCode,
        date,
        tsHours,
        onsiteMinutes,
        vpnMinutes,
        taskMinutes,
        nightMinutes,
        isWeekend,
        missingEvidence,
      });
    }

    return features;
  }

  private async applyRules(feature: EmployeeProjectDayFeatures): Promise<{ rulesTriggered: string[] }> {
    const rulesTriggered: string[] = [];

    // R1: ts_hours > 0 AND (onsite + vpn + tasks) = 0
    if (feature.tsHours > 0 && feature.onsiteMinutes === 0 && feature.vpnMinutes === 0 && feature.taskMinutes === 0) {
      rulesTriggered.push("R1");
    }

    // R2: >12h weekday OR >8h weekend
    if ((!feature.isWeekend && feature.tsHours > 12) || (feature.isWeekend && feature.tsHours > 8)) {
      rulesTriggered.push("R2");
    }

    // R3: overlapping task windows across different projects same day
    if (await this.hasOverlappingTasks(feature.empCode, feature.date)) {
      rulesTriggered.push("R3");
    }

    // R4: offsite all day (no badge) and no vpn while hours > 0
    if (feature.tsHours > 0 && feature.onsiteMinutes === 0 && feature.vpnMinutes === 0) {
      rulesTriggered.push("R4");
    }

    return { rulesTriggered };
  }

  private calculateOnsiteMinutes(badgeLogs: BadgeLog[], date: string): number {
    const dayLogs = badgeLogs.filter(b => b.timestamp.startsWith(date));
    if (dayLogs.length === 0) return 0;
    
    // Sort by timestamp
    dayLogs.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    
    let totalMinutes = 0;
    let entryTime: Date | null = null;
    
    for (const log of dayLogs) {
      const timestamp = new Date(log.timestamp);
      
      if (log.action === "entry") {
        entryTime = timestamp;
      } else if (log.action === "exit" && entryTime) {
        const minutes = (timestamp.getTime() - entryTime.getTime()) / (1000 * 60);
        totalMinutes += minutes;
        entryTime = null;
      }
    }
    
    return Math.round(totalMinutes);
  }

  private calculateVpnMinutes(vpnSessions: VpnSession[], date: string): number {
    const daySessions = vpnSessions.filter(v => v.connectTime.startsWith(date));
    
    let totalMinutes = 0;
    for (const session of daySessions) {
      const connectTime = new Date(session.connectTime);
      const disconnectTime = session.disconnectTime ? new Date(session.disconnectTime) : new Date();
      
      const minutes = (disconnectTime.getTime() - connectTime.getTime()) / (1000 * 60);
      totalMinutes += minutes;
    }
    
    return Math.round(totalMinutes);
  }

  private calculateTaskMinutes(taskLogs: TaskLog[], date: string): number {
    const dayTasks = taskLogs.filter(t => t.startTime.startsWith(date));
    
    let totalMinutes = 0;
    for (const task of dayTasks) {
      const startTime = new Date(task.startTime);
      const endTime = new Date(task.endTime);
      
      const minutes = (endTime.getTime() - startTime.getTime()) / (1000 * 60);
      totalMinutes += minutes;
    }
    
    return Math.round(totalMinutes);
  }

  private calculateNightMinutes(logs: any[], date: string): number {
    // Count activity between 22:00 and 06:00
    let nightMinutes = 0;
    
    for (const log of logs) {
      const timestamp = log.timestamp || log.connectTime || log.startTime;
      if (!timestamp || !timestamp.startsWith(date)) continue;
      
      const time = new Date(timestamp);
      const hour = time.getHours();
      
      if (hour >= 22 || hour <= 6) {
        nightMinutes += 60; // Simplified: count each log as 1 hour
      }
    }
    
    return nightMinutes;
  }

  private isWeekend(date: string): boolean {
    const day = new Date(date).getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  }

  private async hasOverlappingTasks(empCode: string, date: string): Promise<boolean> {
    const taskLogs = await storage.getTaskLogsByEmployeeAndDate(empCode, date);
    
    // Group by project
    const projectTasks = new Map<string, TaskLog[]>();
    for (const task of taskLogs) {
      if (!projectTasks.has(task.projectCode)) {
        projectTasks.set(task.projectCode, []);
      }
      projectTasks.get(task.projectCode)!.push(task);
    }
    
    // Check for overlaps between different projects
    const projects = Array.from(projectTasks.keys());
    for (let i = 0; i < projects.length; i++) {
      for (let j = i + 1; j < projects.length; j++) {
        const tasks1 = projectTasks.get(projects[i])!;
        const tasks2 = projectTasks.get(projects[j])!;
        
        for (const task1 of tasks1) {
          for (const task2 of tasks2) {
            if (this.tasksOverlap(task1, task2)) {
              return true;
            }
          }
        }
      }
    }
    
    return false;
  }

  private tasksOverlap(task1: TaskLog, task2: TaskLog): boolean {
    const start1 = new Date(task1.startTime);
    const end1 = new Date(task1.endTime);
    const start2 = new Date(task2.startTime);
    const end2 = new Date(task2.endTime);
    
    return start1 < end2 && start2 < end1;
  }

  private generateExplanation(feature: EmployeeProjectDayFeatures, rulesTriggered: string[]): string {
    const explanations: string[] = [];
    
    for (const rule of rulesTriggered) {
      switch (rule) {
        case "R1":
          explanations.push(`Employee logged ${feature.tsHours} hours but has zero evidence (no badge, VPN, or task activity)`);
          break;
        case "R2":
          const limit = feature.isWeekend ? 8 : 12;
          explanations.push(`${feature.tsHours} hours exceeds the ${limit}-hour ${feature.isWeekend ? 'weekend' : 'weekday'} limit`);
          break;
        case "R3":
          explanations.push("Overlapping task windows detected across different projects on the same day");
          break;
        case "R4":
          explanations.push("Employee worked offsite with no VPN connection while logging hours");
          break;
      }
    }
    
    return explanations.join("; ");
  }
}

export const detectionService = new AnomalyDetectionService();
