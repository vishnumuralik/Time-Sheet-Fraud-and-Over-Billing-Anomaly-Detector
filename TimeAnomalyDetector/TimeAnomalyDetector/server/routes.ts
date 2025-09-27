import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import multer from "multer";

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}
import { z } from "zod";
import { storage } from "./storage";
import { parseCSV, convertToInsertFormat } from "./utils/csvParser";
import { detectionService } from "./services/detection";
import { notificationService } from "./services/notification";
import { seedDemoData } from "./data/demo-data";
import {
  csvTimesheetSchema,
  csvBadgeLogSchema,
  csvVpnSessionSchema,
  csvTaskLogSchema,
  insertReviewSchema,
  type CsvTimesheet,
  type CsvBadgeLog,
  type CsvVpnSession,
  type CsvTaskLog,
} from "@shared/schema";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // Ingest endpoints
  app.post("/api/ingest/timesheets", upload.single("file"), async (req: MulterRequest, res) => {
    try {
      let data: CsvTimesheet[];
      
      if (req.file) {
        // CSV upload
        const csvContent = req.file.buffer.toString();
        const { data: csvData, errors } = parseCSV(csvContent, csvTimesheetSchema);
        
        if (errors.length > 0) {
          return res.status(400).json({ error: "CSV parsing errors", details: errors });
        }
        
        data = csvData;
      } else {
        // JSON payload
        const schema = z.array(csvTimesheetSchema);
        data = schema.parse(req.body);
      }

      const timesheets = convertToInsertFormat(data, (item) => ({
        empCode: item.emp_code,
        projectCode: item.project_code,
        date: item.date,
        hours: item.hours,
      }));

      await storage.insertTimesheets(timesheets);
      res.json({ message: `Inserted ${timesheets.length} timesheet records` });
    } catch (error) {
      console.error("Error ingesting timesheets:", error);
      res.status(500).json({ error: "Failed to ingest timesheets" });
    }
  });

  app.post("/api/ingest/badge", upload.single("file"), async (req: MulterRequest, res) => {
    try {
      let data: CsvBadgeLog[];
      
      if (req.file) {
        const csvContent = req.file.buffer.toString();
        const { data: csvData, errors } = parseCSV(csvContent, csvBadgeLogSchema);
        
        if (errors.length > 0) {
          return res.status(400).json({ error: "CSV parsing errors", details: errors });
        }
        
        data = csvData;
      } else {
        const schema = z.array(csvBadgeLogSchema);
        data = schema.parse(req.body);
      }

      const badgeLogs = convertToInsertFormat(data, (item) => ({
        empCode: item.emp_code,
        timestamp: item.timestamp,
        action: item.action,
      }));

      await storage.insertBadgeLogs(badgeLogs);
      res.json({ message: `Inserted ${badgeLogs.length} badge log records` });
    } catch (error) {
      console.error("Error ingesting badge logs:", error);
      res.status(500).json({ error: "Failed to ingest badge logs" });
    }
  });

  app.post("/api/ingest/vpn", upload.single("file"), async (req: MulterRequest, res) => {
    try {
      let data: CsvVpnSession[];
      
      if (req.file) {
        const csvContent = req.file.buffer.toString();
        const { data: csvData, errors } = parseCSV(csvContent, csvVpnSessionSchema);
        
        if (errors.length > 0) {
          return res.status(400).json({ error: "CSV parsing errors", details: errors });
        }
        
        data = csvData;
      } else {
        const schema = z.array(csvVpnSessionSchema);
        data = schema.parse(req.body);
      }

      const vpnSessions = convertToInsertFormat(data, (item) => ({
        empCode: item.emp_code,
        connectTime: item.connect_time,
        disconnectTime: item.disconnect_time,
      }));

      await storage.insertVpnSessions(vpnSessions);
      res.json({ message: `Inserted ${vpnSessions.length} VPN session records` });
    } catch (error) {
      console.error("Error ingesting VPN sessions:", error);
      res.status(500).json({ error: "Failed to ingest VPN sessions" });
    }
  });

  app.post("/api/ingest/tasks", upload.single("file"), async (req: MulterRequest, res) => {
    try {
      let data: CsvTaskLog[];
      
      if (req.file) {
        const csvContent = req.file.buffer.toString();
        const { data: csvData, errors } = parseCSV(csvContent, csvTaskLogSchema);
        
        if (errors.length > 0) {
          return res.status(400).json({ error: "CSV parsing errors", details: errors });
        }
        
        data = csvData;
      } else {
        const schema = z.array(csvTaskLogSchema);
        data = schema.parse(req.body);
      }

      const taskLogs = convertToInsertFormat(data, (item) => ({
        empCode: item.emp_code,
        projectCode: item.project_code,
        startTime: item.start_time,
        endTime: item.end_time,
      }));

      await storage.insertTaskLogs(taskLogs);
      res.json({ message: `Inserted ${taskLogs.length} task log records` });
    } catch (error) {
      console.error("Error ingesting task logs:", error);
      res.status(500).json({ error: "Failed to ingest task logs" });
    }
  });

  // Detection endpoint
  app.post("/api/detect/daily", async (req, res) => {
    try {
      const date = req.query.date as string || new Date().toISOString().split("T")[0];
      
      await detectionService.detectAnomaliesForDate(date);
      
      res.json({ message: `Anomaly detection completed for ${date}` });
    } catch (error) {
      console.error("Error during anomaly detection:", error);
      res.status(500).json({ error: "Anomaly detection failed" });
    }
  });

  // Anomaly endpoints
  app.get("/api/anomalies", async (req, res) => {
    try {
      const filters = {
        status: req.query.status as string,
        empCode: req.query.empCode as string,
        projectCode: req.query.projectCode as string,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
      };

      // Remove undefined values
      Object.keys(filters).forEach(key => {
        if (filters[key as keyof typeof filters] === undefined) {
          delete filters[key as keyof typeof filters];
        }
      });

      const anomalies = await storage.getAnomalies(filters);
      res.json(anomalies);
    } catch (error) {
      console.error("Error fetching anomalies:", error);
      res.status(500).json({ error: "Failed to fetch anomalies" });
    }
  });

  app.get("/api/anomalies/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const anomaly = await storage.getAnomalyById(id);
      
      if (!anomaly) {
        return res.status(404).json({ error: "Anomaly not found" });
      }

      // Get associated evidence
      const timesheets = await storage.getTimesheetsByEmployeeAndDate(anomaly.empCode, anomaly.date);
      const badgeLogs = await storage.getBadgeLogsByEmployeeAndDate(anomaly.empCode, anomaly.date);
      const vpnSessions = await storage.getVpnSessionsByEmployeeAndDate(anomaly.empCode, anomaly.date);
      const taskLogs = await storage.getTaskLogsByEmployeeAndDate(anomaly.empCode, anomaly.date);
      const reviews = await storage.getReviewsByAnomalyId(id);

      res.json({
        anomaly,
        evidence: {
          timesheets,
          badgeLogs,
          vpnSessions,
          taskLogs,
        },
        reviews,
      });
    } catch (error) {
      console.error("Error fetching anomaly details:", error);
      res.status(500).json({ error: "Failed to fetch anomaly details" });
    }
  });

  app.post("/api/anomalies/:id/review", async (req, res) => {
    try {
      const anomalyId = parseInt(req.params.id);
      const reviewData = insertReviewSchema.parse({
        ...req.body,
        anomalyId,
        reviewedAt: new Date().toISOString(),
      });

      // Update anomaly status
      let newStatus = "";
      switch (reviewData.action) {
        case "ACK":
          newStatus = "ACK";
          break;
        case "ESCALATE":
          newStatus = "ESCALATED";
          break;
        case "DISMISS":
          newStatus = "DISMISSED";
          break;
        case "CONFIRM":
          newStatus = "CONFIRMED";
          break;
        default:
          return res.status(400).json({ error: "Invalid action" });
      }

      await storage.updateAnomalyStatus(anomalyId, newStatus);
      const review = await storage.insertReview(reviewData);

      // Send notification if escalated
      if (reviewData.action === "ESCALATE") {
        const anomaly = await storage.getAnomalyById(anomalyId);
        if (anomaly) {
          await notificationService.sendEscalationNotification(anomaly);
        }
      }

      res.json({ review, message: `Anomaly ${reviewData.action}ed successfully` });
    } catch (error) {
      console.error("Error reviewing anomaly:", error);
      res.status(500).json({ error: "Failed to review anomaly" });
    }
  });

  // Stats endpoints
  app.get("/api/stats/anomalies", async (req, res) => {
    try {
      const stats = await storage.getAnomalyStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching anomaly stats:", error);
      res.status(500).json({ error: "Failed to fetch anomaly stats" });
    }
  });

  app.get("/api/stats/data", async (req, res) => {
    try {
      const counts = await storage.getDataCounts();
      res.json(counts);
    } catch (error) {
      console.error("Error fetching data counts:", error);
      res.status(500).json({ error: "Failed to fetch data counts" });
    }
  });

  // Demo data seeding
  app.post("/api/seed-demo", async (req, res) => {
    try {
      await seedDemoData();
      res.json({ message: "Demo data seeded successfully" });
    } catch (error) {
      console.error("Error seeding demo data:", error);
      res.status(500).json({ error: "Failed to seed demo data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
