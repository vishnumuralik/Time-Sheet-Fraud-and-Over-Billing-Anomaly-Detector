import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  AlertCircle, 
  Upload, 
  BarChart3, 
  Search
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/anomalies", label: "Anomalies", icon: AlertCircle },
  { href: "/upload", label: "Upload Data", icon: Upload },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">Anomaly Detector</h1>
        <p className="text-sm text-muted-foreground mt-1">Timesheet Monitoring</p>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href === "/anomalies" && location.startsWith("/anomalies"));
          
          return (
            <Link key={item.href} href={item.href}>
              <a 
                className={cn(
                  "flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
                data-testid={`nav-${item.label.toLowerCase().replace(" ", "-")}`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </a>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
