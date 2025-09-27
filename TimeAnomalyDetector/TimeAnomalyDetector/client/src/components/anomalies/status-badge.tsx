import { Badge } from "@/components/ui/badge";

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN":
        return "bg-yellow-100 text-yellow-800 hover:bg-yellow-100/80";
      case "ACK":
        return "bg-green-100 text-green-800 hover:bg-green-100/80";
      case "ESCALATED":
        return "bg-red-100 text-red-800 hover:bg-red-100/80";
      case "DISMISSED":
        return "bg-gray-100 text-gray-800 hover:bg-gray-100/80";
      case "CONFIRMED":
        return "bg-blue-100 text-blue-800 hover:bg-blue-100/80";
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-100/80";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "ACK":
        return "Acknowledged";
      case "ESCALATED":
        return "Escalated";
      case "DISMISSED":
        return "Dismissed";
      case "CONFIRMED":
        return "Confirmed";
      default:
        return status;
    }
  };

  return (
    <Badge 
      className={getStatusColor(status)}
      data-testid={`status-badge-${status.toLowerCase()}`}
    >
      {getStatusLabel(status)}
    </Badge>
  );
}
