import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileText, Key, Shield, CheckSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UploadCardProps {
  title: string;
  description: string;
  endpoint: string;
  expectedColumns: string;
  currentRecords: number;
  icon: "timesheets" | "badge" | "vpn" | "tasks";
}

const iconMap = {
  timesheets: FileText,
  badge: Key,
  vpn: Shield,
  tasks: CheckSquare,
};

export default function UploadCard({
  title,
  description,
  endpoint,
  expectedColumns,
  currentRecords,
  icon,
}: UploadCardProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const IconComponent = iconMap[icon];

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Upload failed");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Upload Successful",
        description: data.message,
      });
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ["/api/stats/data"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "text/csv") {
      setSelectedFile(file);
    } else {
      toast({
        title: "Invalid File",
        description: "Please select a CSV file.",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  return (
    <Card data-testid={`card-upload-${icon}`}>
      <CardContent className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <IconComponent className="w-6 h-6 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">{description}</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
            <Input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
              id={`file-${icon}`}
              data-testid={`input-file-${icon}`}
            />
            <Label htmlFor={`file-${icon}`} className="cursor-pointer block">
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {selectedFile ? `Selected: ${selectedFile.name}` : "Drop CSV file here or click to browse"}
              </p>
            </Label>
          </div>
          
          <Button
            type="submit"
            disabled={!selectedFile || uploadMutation.isPending}
            className="w-full"
            data-testid={`button-upload-${icon}`}
          >
            {uploadMutation.isPending ? "Uploading..." : `Upload ${title}`}
          </Button>
          
          <p className="text-xs text-muted-foreground" data-testid={`text-columns-${icon}`}>
            Expected columns: {expectedColumns}
          </p>
        </form>
        
        <div className="mt-4 p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground" data-testid={`text-records-${icon}`}>
            Current records: <span className="font-medium text-foreground">{currentRecords}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
