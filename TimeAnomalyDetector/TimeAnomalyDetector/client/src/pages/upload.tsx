import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import UploadCard from "@/components/upload/upload-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface DataCounts {
  timesheets: number;
  badgeLogs: number;
  vpnSessions: number;
  taskLogs: number;
}

export default function Upload() {
  const { toast } = useToast();

  const { data: dataCounts, isLoading } = useQuery<DataCounts>({
    queryKey: ["/api/stats/data"],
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

  const counts = dataCounts || { timesheets: 0, badgeLogs: 0, vpnSessions: 0, taskLogs: 0 };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Upload Data</h2>
        <p className="text-muted-foreground mt-1">Import CSV files for timesheets, badge logs, VPN sessions, and task logs</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UploadCard
          title="Timesheets"
          description="Upload employee timesheet data with hours logged per project"
          endpoint="/api/ingest/timesheets"
          expectedColumns="emp_code, project_code, date, hours"
          currentRecords={counts.timesheets}
          icon="timesheets"
        />

        <UploadCard
          title="Badge Logs"
          description="Upload office badge scan data for entry and exit times"
          endpoint="/api/ingest/badge"
          expectedColumns="emp_code, timestamp, action"
          currentRecords={counts.badgeLogs}
          icon="badge"
        />

        <UploadCard
          title="VPN Sessions"
          description="Upload VPN connection logs with connect and disconnect times"
          endpoint="/api/ingest/vpn"
          expectedColumns="emp_code, connect_time, disconnect_time"
          currentRecords={counts.vpnSessions}
          icon="vpn"
        />

        <UploadCard
          title="Task Logs"
          description="Upload task activity logs with start and end times per project"
          endpoint="/api/ingest/tasks"
          expectedColumns="emp_code, project_code, start_time, end_time"
          currentRecords={counts.taskLogs}
          icon="tasks"
        />
      </div>

      {/* Bulk Operations */}
      <Card data-testid="card-bulk-operations">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={handleSeedDemo}
              data-testid="button-seed-demo"
            >
              Load Demo Data
            </Button>
            <Button
              onClick={handleRunDetection}
              data-testid="button-run-detection"
            >
              Run Detection After Upload
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
