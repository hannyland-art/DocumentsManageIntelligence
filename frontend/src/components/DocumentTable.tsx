import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "./StatusBadge";
import type { DocumentListItem } from "@/types";
import { DocumentStatus } from "@/types";
import { FileText, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface DocumentTableProps {
  documents: DocumentListItem[];
  onSelect: (id: string) => void;
  selectedId?: string;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function DocumentTable({ documents, onSelect, selectedId }: DocumentTableProps) {
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <FileText className="mb-4 h-16 w-16 text-muted-foreground/40" />
        <p className="text-acc-lg font-medium text-muted-foreground">No documents yet</p>
        <p className="mt-1 text-acc-base text-muted-foreground/70">
          Upload your first document to get started
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-acc-sm">File Name</TableHead>
            <TableHead className="text-acc-sm">Upload Date</TableHead>
            <TableHead className="text-acc-sm">Short Description</TableHead>
            <TableHead className="text-acc-sm">Status</TableHead>
            <TableHead className="text-acc-sm text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((doc) => (
            <TableRow
              key={doc.documentId}
              className={`cursor-pointer transition-colors ${
                selectedId === doc.documentId ? "bg-accent" : "hover:bg-muted/50"
              }`}
              onClick={() => onSelect(doc.documentId)}
              tabIndex={0}
              role="button"
              aria-label={`View details for ${doc.fileName}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(doc.documentId);
                }
              }}
            >
              <TableCell className="text-acc-base font-medium">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate max-w-[200px]">{doc.fileName}</span>
                </div>
              </TableCell>
              <TableCell className="text-acc-sm text-muted-foreground">
                {formatDate(doc.uploadDate)}
              </TableCell>
              <TableCell className="text-acc-sm max-w-[300px]">
                <span className="line-clamp-2">
                  {doc.shortDescription || (
                    <span className="italic text-muted-foreground">
                      {doc.status === DocumentStatus.PROCESSING
                        ? "Analyzing..."
                        : doc.status === DocumentStatus.FAILED
                        ? "Analysis failed"
                        : "Pending analysis"}
                    </span>
                  )}
                </span>
              </TableCell>
              <TableCell>
                <StatusBadge status={doc.status} />
              </TableCell>
              <TableCell className="text-right">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`View details for ${doc.fileName}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(doc.documentId);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>View details</TooltipContent>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
