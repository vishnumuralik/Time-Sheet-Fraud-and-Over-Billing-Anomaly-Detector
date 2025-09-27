import { apiRequest } from "./queryClient";

export const api = {
  // Anomaly operations
  getAnomalies: (filters?: any) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value as string);
      });
    }
    const url = `/api/anomalies${params.toString() ? `?${params.toString()}` : ""}`;
    return fetch(url).then(res => res.json());
  },

  getAnomalyById: (id: string) => 
    fetch(`/api/anomalies/${id}`).then(res => res.json()),

  reviewAnomaly: (id: string, action: string) =>
    apiRequest("POST", `/api/anomalies/${id}/review`, { action }),

  // Detection
  runDetection: (date?: string) => {
    const url = `/api/detect/daily${date ? `?date=${date}` : ""}`;
    return apiRequest("POST", url);
  },

  // Stats
  getAnomalyStats: () => 
    fetch("/api/stats/anomalies").then(res => res.json()),

  getDataCounts: () =>
    fetch("/api/stats/data").then(res => res.json()),

  // Demo data
  seedDemo: () => 
    apiRequest("POST", "/api/seed-demo"),
};
