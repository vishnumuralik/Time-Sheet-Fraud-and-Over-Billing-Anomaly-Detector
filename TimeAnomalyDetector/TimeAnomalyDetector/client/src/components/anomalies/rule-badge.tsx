import { Badge } from "@/components/ui/badge";

interface RuleBadgeProps {
  rule: string;
}

export default function RuleBadge({ rule }: RuleBadgeProps) {
  return (
    <Badge 
      className="bg-destructive/10 text-destructive hover:bg-destructive/20"
      data-testid={`rule-badge-${rule.toLowerCase()}`}
    >
      {rule}
    </Badge>
  );
}
