import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import StatusBadge from "./status-badge";
import RuleBadge from "./rule-badge";

interface AnomalyTableProps {
  anomalies: any[];
}

export default function AnomalyTable({ anomalies }: AnomalyTableProps) {
  if (anomalies.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-muted-foreground">
          <div className="w-16 h-16 mx-auto mb-4 opacity-50 rounded-full bg-muted flex items-center justify-center">
            <span className="text-2xl">📊</span>
          </div>
          <p className="text-lg font-medium">No anomalies found</p>
          <p className="text-sm mt-1">Try adjusting your filters or running detection</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto" data-testid="anomaly-table">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Employee</TableHead>
            <TableHead>Project</TableHead>
            <TableHead>Rules Triggered</TableHead>
            <TableHead>Score</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {anomalies.map((anomaly) => {
            const rules = JSON.parse(anomaly.rulesTriggered);
            
            return (
              <TableRow key={anomaly.id} className="hover:bg-muted/50" data-testid={`anomaly-row-${anomaly.id}`}>
                <TableCell className="font-medium" data-testid={`text-anomaly-id-${anomaly.id}`}>
                  #{anomaly.id}
                </TableCell>
                <TableCell data-testid={`text-anomaly-date-${anomaly.id}`}>
                  {anomaly.date}
                </TableCell>
                <TableCell data-testid={`text-anomaly-employee-${anomaly.id}`}>
                  {anomaly.empCode}
                </TableCell>
                <TableCell data-testid={`text-anomaly-project-${anomaly.id}`}>
                  {anomaly.projectCode}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1" data-testid={`rules-badges-${anomaly.id}`}>
                    {rules.map((rule: string) => (
                      <RuleBadge key={rule} rule={rule} />
                    ))}
                  </div>
                </TableCell>
                <TableCell data-testid={`text-anomaly-score-${anomaly.id}`}>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive">
                    {anomaly.ensembleScore}
                  </span>
                </TableCell>
                <TableCell data-testid={`status-badge-${anomaly.id}`}>
                  <StatusBadge status={anomaly.status} />
                </TableCell>
                <TableCell>
                  <Link href={`/anomalies/${anomaly.id}`}>
                    <Button 
                      variant="link" 
                      className="p-0 h-auto text-primary hover:text-primary/80"
                      data-testid={`button-view-details-${anomaly.id}`}
                    >
                      View Details
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
