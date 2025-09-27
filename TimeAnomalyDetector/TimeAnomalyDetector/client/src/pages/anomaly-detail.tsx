import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import StatusBadge from "@/components/anomalies/status-badge";
import RuleBadge from "@/components/anomalies/rule-badge";

export default function AnomalyDetail() {
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{
    anomaly: any;
    evidence: {
      timesheets: any[];
      badgeLogs: any[];
      vpnSessions: any[];
      taskLogs: any[];
    };
    reviews: any[];
  }>({
    queryKey: ["/api/anomalies", id],
    enabled: !!id,
  });

  const reviewMutation = useMutation({
    mutationFn: async (action: string) => {
      return apiRequest("POST", `/api/anomalies/${id}/review`, { action });
    },
    onSuccess: (_, action) => {
      toast({
        title: "Review Submitted",
        description: `Anomaly has been ${action.toLowerCase()}ed successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/anomalies"] });
    },
    onError: () => {
      toast({
        title: "Review Failed",
        description: "Failed to submit review.",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/2"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-48 bg-muted rounded"></div>
            </div>
            <div className="h-64 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-2">Anomaly Not Found</h2>
          <p className="text-muted-foreground mb-4">The anomaly you're looking for doesn't exist.</p>
          <Link href="/anomalies">
            <Button data-testid="button-back-to-anomalies">Back to Anomalies</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { anomaly, evidence, reviews } = data;
  const rules = JSON.parse(anomaly.rulesTriggered);
  const totalHours = evidence.timesheets.reduce((sum: number, ts: any) => sum + ts.hours, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/anomalies">
            <Button variant="ghost" size="sm" data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-foreground" data-testid="text-anomaly-title">
              Anomaly #{anomaly.id}
            </h2>
            <p className="text-muted-foreground mt-1">
              Employee {anomaly.empCode} • Project {anomaly.projectCode} • {anomaly.date}
            </p>
          </div>
        </div>
        <StatusBadge status={anomaly.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Summary */}
          <Card data-testid="card-summary">
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Timesheet Hours</p>
                  <p className="text-lg font-semibold text-foreground" data-testid="text-timesheet-hours">
                    {totalHours}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Ensemble Score</p>
                  <p className="text-lg font-semibold text-destructive" data-testid="text-ensemble-score">
                    {anomaly.ensembleScore}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Badge Logs</p>
                  <p className="text-lg font-semibold text-foreground" data-testid="text-badge-logs">
                    {evidence.badgeLogs.length}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">VPN Sessions</p>
                  <p className="text-lg font-semibold text-foreground" data-testid="text-vpn-sessions">
                    {evidence.vpnSessions.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rules Triggered */}
          <Card data-testid="card-rules-triggered">
            <CardHeader>
              <CardTitle>Rules Triggered</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {rules.map((rule: string) => (
                  <div key={rule} className="flex items-start gap-3 p-3 bg-destructive/5 rounded-lg border border-destructive/20">
                    <RuleBadge rule={rule} />
                    <div>
                      <p className="font-medium text-foreground">
                        {getRuleTitle(rule)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {getRuleDescription(rule, anomaly, totalHours)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Evidence Timeline */}
          <Card data-testid="card-evidence-timeline">
            <CardHeader>
              <CardTitle>Evidence Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {evidence.badgeLogs.length === 0 && evidence.vpnSessions.length === 0 && evidence.taskLogs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="w-12 h-12 mx-auto mb-4 opacity-50 rounded-full bg-muted flex items-center justify-center">
                    <ArrowLeft className="w-6 h-6" />
                  </div>
                  <p>No evidence found for this date</p>
                  <p className="text-sm mt-1">No badge scans, VPN sessions, or task activities recorded</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {evidence.badgeLogs.map((log: any) => (
                    <div key={log.id} className="flex items-center gap-3 p-2 rounded border">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Badge {log.action} at {new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                  {evidence.vpnSessions.map((session: any) => (
                    <div key={session.id} className="flex items-center gap-3 p-2 rounded border">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-sm">
                        VPN session {new Date(session.connectTime).toLocaleTimeString()} - {
                          session.disconnectTime ? new Date(session.disconnectTime).toLocaleTimeString() : "Active"
                        }
                      </span>
                    </div>
                  ))}
                  {evidence.taskLogs.map((task: any) => (
                    <div key={task.id} className="flex items-center gap-3 p-2 rounded border">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      <span className="text-sm">
                        Task {task.projectCode} {new Date(task.startTime).toLocaleTimeString()} - {new Date(task.endTime).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Action Panel */}
        <div className="space-y-6">
          <Card data-testid="card-review-actions">
            <CardHeader>
              <CardTitle>Review Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                className="w-full bg-green-600 hover:bg-green-700"
                onClick={() => reviewMutation.mutate("ACK")}
                disabled={reviewMutation.isPending}
                data-testid="button-acknowledge"
              >
                Acknowledge
              </Button>
              <Button 
                className="w-full bg-red-600 hover:bg-red-700"
                onClick={() => reviewMutation.mutate("ESCALATE")}
                disabled={reviewMutation.isPending}
                data-testid="button-escalate"
              >
                Escalate
              </Button>
              <Button 
                className="w-full bg-gray-600 hover:bg-gray-700"
                onClick={() => reviewMutation.mutate("DISMISS")}
                disabled={reviewMutation.isPending}
                data-testid="button-dismiss"
              >
                Dismiss
              </Button>
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700"
                onClick={() => reviewMutation.mutate("CONFIRM")}
                disabled={reviewMutation.isPending}
                data-testid="button-confirm"
              >
                Confirm Anomaly
              </Button>
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card data-testid="card-metadata">
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span className="text-foreground" data-testid="text-created-at">
                  {new Date(anomaly.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ensemble Score</span>
                <span className="text-foreground font-medium" data-testid="text-score">
                  {anomaly.ensembleScore}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rules Hit</span>
                <span className="text-foreground" data-testid="text-rules-hit">
                  {rules.length}/4
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last Updated</span>
                <span className="text-foreground" data-testid="text-updated-at">
                  {new Date(anomaly.updatedAt).toLocaleString()}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function getRuleTitle(rule: string): string {
  switch (rule) {
    case "R1": return "Missing Evidence";
    case "R2": return "Excessive Hours";
    case "R3": return "Overlapping Tasks";
    case "R4": return "Offsite Inconsistency";
    default: return rule;
  }
}

function getRuleDescription(rule: string, anomaly: any, totalHours: number): string {
  switch (rule) {
    case "R1": return `Employee logged ${totalHours} hours but has zero evidence (no badge, VPN, or task activity)`;
    case "R2": return `${totalHours} hours exceeds the allowed limit`;
    case "R3": return "Overlapping task windows detected across different projects on the same day";
    case "R4": return "Employee worked offsite with no VPN connection while logging hours";
    default: return "Rule triggered";
  }
}
