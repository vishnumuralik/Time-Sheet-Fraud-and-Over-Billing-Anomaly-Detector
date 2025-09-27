import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AnomalyTable from "@/components/anomalies/anomaly-table";

export default function Anomalies() {
  const { toast } = useToast();
  const [filters, setFilters] = useState({
    status: "",
    empCode: "",
    dateFrom: "",
    dateTo: "",
  });

  const { data: anomalies, isLoading, refetch } = useQuery({
    queryKey: ["/api/anomalies", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      
      const url = `/api/anomalies${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch anomalies");
      return response.json();
    },
  });

  const handleRunDetection = async () => {
    try {
      await apiRequest("POST", "/api/detect/daily");
      toast({
        title: "Detection Complete",
        description: "Anomaly detection has been run for today.",
      });
      refetch();
    } catch (error) {
      toast({
        title: "Detection Failed",
        description: "Failed to run anomaly detection.",
        variant: "destructive",
      });
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    // Convert "all" back to empty string for the API
    const filterValue = value === "all" ? "" : value;
    setFilters(prev => ({ ...prev, [key]: filterValue }));
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Anomalies</h2>
          <p className="text-muted-foreground mt-1">Monitor and review timesheet irregularities</p>
        </div>
        <Button onClick={handleRunDetection} data-testid="button-run-detection">
          <RefreshCw className="w-4 h-4 mr-2" />
          Run Detection
        </Button>
      </div>

      {/* Filters */}
      <Card data-testid="card-filters">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="status-filter">Status</Label>
              <Select 
                value={filters.status} 
                onValueChange={(value) => handleFilterChange("status", value)}
              >
                <SelectTrigger data-testid="select-status-filter">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="OPEN">Open</SelectItem>
                  <SelectItem value="ACK">Acknowledged</SelectItem>
                  <SelectItem value="ESCALATED">Escalated</SelectItem>
                  <SelectItem value="DISMISSED">Dismissed</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="emp-filter">Employee</Label>
              <Input
                id="emp-filter"
                placeholder="Employee code..."
                value={filters.empCode}
                onChange={(e) => handleFilterChange("empCode", e.target.value)}
                data-testid="input-emp-filter"
              />
            </div>
            <div>
              <Label htmlFor="date-from-filter">Date From</Label>
              <Input
                id="date-from-filter"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
                data-testid="input-date-from-filter"
              />
            </div>
            <div>
              <Label htmlFor="date-to-filter">Date To</Label>
              <Input
                id="date-to-filter"
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange("dateTo", e.target.value)}
                data-testid="input-date-to-filter"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Anomalies Table */}
      <Card data-testid="card-anomalies-table">
        <CardContent className="p-0">
          <AnomalyTable anomalies={anomalies || []} />
        </CardContent>
      </Card>
    </div>
  );
}
