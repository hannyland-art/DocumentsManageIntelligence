import { Badge } from "@/components/ui/badge";
import { DocumentStatus } from "@/types";
import { Loader2, CheckCircle2, AlertCircle, Upload } from "lucide-react";

const statusConfig: Record<
  DocumentStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode }
> = {
  [DocumentStatus.UPLOADED]: {
    label: "Uploaded",
    variant: "outline",
    icon: <Upload className="mr-1 h-3 w-3" />,
  },
  [DocumentStatus.PROCESSING]: {
    label: "Processing",
    variant: "secondary",
    icon: <Loader2 className="mr-1 h-3 w-3 animate-spin" />,
  },
  [DocumentStatus.READY]: {
    label: "Ready",
    variant: "default",
    icon: <CheckCircle2 className="mr-1 h-3 w-3" />,
  },
  [DocumentStatus.FAILED]: {
    label: "Failed",
    variant: "destructive",
    icon: <AlertCircle className="mr-1 h-3 w-3" />,
  },
};

interface StatusBadgeProps {
  status: DocumentStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] ?? statusConfig[DocumentStatus.UPLOADED];
  return (
    <Badge variant={config.variant} className="inline-flex items-center text-acc-sm">
      {config.icon}
      {config.label}
    </Badge>
  );
}
