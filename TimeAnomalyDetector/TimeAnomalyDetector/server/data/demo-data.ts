import { storage } from "../storage";
import type { InsertTimesheet, InsertBadgeLog, InsertVpnSession, InsertTaskLog } from "@shared/schema";

export async function seedDemoData(): Promise<void> {
  console.log("Seeding demo data...");

  const demoDate = "2025-09-26";

  // Demo timesheets
  const timesheets: InsertTimesheet[] = [
    { empCode: "E1", projectCode: "P1", date: demoDate, hours: 13.0 }, // Will trigger R1 + R2
    { empCode: "E2", projectCode: "P1", date: demoDate, hours: 8.0 },  // Normal
    { empCode: "E3", projectCode: "P1", date: demoDate, hours: 4.0 },  // Part of overlapping
    { empCode: "E3", projectCode: "P2", date: demoDate, hours: 4.0 },  // Part of overlapping, will trigger R3
    { empCode: "E4", projectCode: "P1", date: demoDate, hours: 6.0 },  // Normal
  ];

  // Badge logs for normal employees (E2, E4)
  const badgeLogs: InsertBadgeLog[] = [
    { empCode: "E2", timestamp: `${demoDate}T09:00:00Z`, action: "entry" },
    { empCode: "E2", timestamp: `${demoDate}T17:00:00Z`, action: "exit" },
    { empCode: "E4", timestamp: `${demoDate}T08:30:00Z`, action: "entry" },
    { empCode: "E4", timestamp: `${demoDate}T16:30:00Z`, action: "exit" },
  ];

  // VPN sessions for normal employees
  const vpnSessions: InsertVpnSession[] = [
    { empCode: "E2", connectTime: `${demoDate}T09:00:00Z`, disconnectTime: `${demoDate}T17:00:00Z` },
    { empCode: "E4", connectTime: `${demoDate}T08:30:00Z`, disconnectTime: `${demoDate}T16:30:00Z` },
  ];

  // Task logs - E3 has overlapping tasks
  const taskLogs: InsertTaskLog[] = [
    // E2 normal tasks
    { empCode: "E2", projectCode: "P1", startTime: `${demoDate}T09:30:00Z`, endTime: `${demoDate}T12:30:00Z` },
    { empCode: "E2", projectCode: "P1", startTime: `${demoDate}T13:30:00Z`, endTime: `${demoDate}T16:30:00Z` },
    
    // E3 overlapping tasks (will trigger R3)
    { empCode: "E3", projectCode: "P1", startTime: `${demoDate}T10:00:00Z`, endTime: `${demoDate}T12:00:00Z` },
    { empCode: "E3", projectCode: "P2", startTime: `${demoDate}T11:00:00Z`, endTime: `${demoDate}T13:00:00Z` }, // Overlaps with P1
    
    // E4 normal tasks
    { empCode: "E4", projectCode: "P1", startTime: `${demoDate}T09:00:00Z`, endTime: `${demoDate}T12:00:00Z` },
    { empCode: "E4", projectCode: "P1", startTime: `${demoDate}T13:00:00Z`, endTime: `${demoDate}T16:00:00Z` },
  ];

  // Insert all demo data
  await storage.insertTimesheets(timesheets);
  await storage.insertBadgeLogs(badgeLogs);
  await storage.insertVpnSessions(vpnSessions);
  await storage.insertTaskLogs(taskLogs);

  console.log("Demo data seeded successfully");
  console.log(`- ${timesheets.length} timesheets`);
  console.log(`- ${badgeLogs.length} badge logs`);
  console.log(`- ${vpnSessions.length} VPN sessions`);
  console.log(`- ${taskLogs.length} task logs`);
}
