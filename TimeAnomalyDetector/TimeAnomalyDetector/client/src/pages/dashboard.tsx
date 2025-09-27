import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle, Clock, TrendingUp, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AnomalyStats {
  total: number;
  open: number;
  acknowledged: number;
  escalated: number;
  dismissed: number;
  confirmed: number;
}

interface DataCounts {
  timesheets: number;
  badgeLogs: number;
  vpnSessions: number;
  taskLogs: number;
}

interface Anomaly {
  id: number;
  empCode: string;
  projectCode: string;
  date: string;
  rulesTriggered: string;
  ensembleScore: number;
  explanation: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function Dashboard() {
  const { toast } = useToast();

  const { data: anomalyStats, isLoading: statsLoading } = useQuery<AnomalyStats>({
    queryKey: ["/api/stats/anomalies"],
  });

  const { data: dataCounts, isLoading: countsLoading } = useQuery<DataCounts>({
    queryKey: ["/api/stats/data"],
  });

  const { data: recentAnomalies, isLoading: anomaliesLoading } = useQuery<Anomaly[]>({
    queryKey: ["/api/anomalies"],
  });

  const handleRunDetection = async () => {
    try {
      await apiRequest("POST", "/api/detect/daily");
      toast({
        title: "Detection Complete",
        description: "Anomaly detection has been run for today.",
      });
    } catch (error) {
      toast({
        title: "Detection Failed",
        description: "Failed to run anomaly detection.",
        variant: "destructive",
      });
    }
  };

  const handleSeedDemo = async () => {
    try {
      await apiRequest("POST", "/api/seed-demo");
      toast({
        title: "Demo Data Loaded",
        description: "Demo data has been seeded successfully.",
      });
    } catch (error) {
      toast({
        title: "Seeding Failed",
        description: "Failed to seed demo data.",
        variant: "destructive",
      });
    }
  };

  if (statsLoading || countsLoading || anomaliesLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const stats = anomalyStats || { total: 0, open: 0, acknowledged: 0, escalated: 0, dismissed: 0, confirmed: 0 };
  const counts = dataCounts || { timesheets: 0, badgeLogs: 0, vpnSessions: 0, taskLogs: 0 };
  const recent = recentAnomalies?.slice(0, 5) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Dashboard</h2>
          <p className="text-muted-foreground mt-1">Overview of anomaly detection system performance</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleSeedDemo} variant="outline" data-testid="button-seed-demo">
            Load Demo Data
          </Button>
          <Button onClick={handleRunDetection} data-testid="button-run-detection">
            <Search className="w-4 h-4 mr-2" />
            Run Detection
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card data-testid="card-total-anomalies">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Anomalies</p>
                <p className="text-2xl font-bold text-foreground" data-testid="text-total-anomalies">
                  {stats.total}
                </p>
              </div>
              <AlertCircle className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-open-anomalies">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Open Anomalies</p>
                <p className="text-2xl font-bold text-yellow-600" data-testid="text-open-anomalies">
                  {stats.open}
                </p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
            <p className="text-xs text-muted-foreground mt-4">Requires attention</p>
          </CardContent>
        </Card>

        <Card data-testid="card-resolved-anomalies">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Resolved</p>
                <p className="text-2xl font-bold text-green-600" data-testid="text-resolved-anomalies">
                  {stats.acknowledged + stats.dismissed + stats.confirmed}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              {stats.total > 0 
                ? `${Math.round(((stats.acknowledged + stats.dismissed + stats.confirmed) / stats.total) * 100)}% resolution rate`
                : "No data"
              }
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-data-records">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Data Records</p>
                <p className="text-2xl font-bold text-foreground" data-testid="text-data-records">
                  {counts.timesheets + counts.badgeLogs + counts.vpnSessions + counts.taskLogs}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-primary" />
            </div>
            <p className="text-xs text-muted-foreground mt-4">Across all data types</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rules Distribution */}
        <Card data-testid="card-rules-distribution">
          <CardHeader>
            <CardTitle>Data Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-sm text-foreground">Timesheets</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="text-timesheets-count">
                {counts.timesheets}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-sm text-foreground">Badge Logs</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="text-badge-logs-count">
                {counts.badgeLogs}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <span className="text-sm text-foreground">VPN Sessions</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="text-vpn-sessions-count">
                {counts.vpnSessions}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                <span className="text-sm text-foreground">Task Logs</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="text-task-logs-count">
                {counts.taskLogs}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card data-testid="card-recent-activity">
          <CardHeader>
            <CardTitle>Recent Anomalies</CardTitle>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No anomalies detected</p>
                <p className="text-sm mt-1">Upload data and run detection to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recent.map((anomaly: any) => {
                  const rules = JSON.parse(anomaly.rulesTriggered);
                  return (
                    <div key={anomaly.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted" data-testid={`recent-anomaly-${anomaly.id}`}>
                      <div className="w-2 h-2 rounded-full bg-red-500"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">
                          Anomaly #{anomaly.id}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {anomaly.empCode} • {rules.join(", ")}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">{anomaly.date}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
