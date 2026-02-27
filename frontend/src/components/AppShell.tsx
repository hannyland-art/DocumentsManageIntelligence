import { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AccessibilityBar } from "./AccessibilityBar";
import { Button } from "@/components/ui/button";
import { FileUp } from "lucide-react";
import type { FontSize } from "@/types";

interface AppShellProps {
  children: ReactNode;
  fontSize: FontSize;
  highContrast: boolean;
  onToggleFontSize: () => void;
  onToggleHighContrast: () => void;
  onUploadClick: () => void;
}

export function AppShell({
  children,
  fontSize,
  highContrast,
  onToggleFontSize,
  onToggleHighContrast,
  onUploadClick,
}: AppShellProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <span className="text-lg font-bold">D</span>
              </div>
              <div>
                <h1 className="text-acc-lg font-bold tracking-tight">DocBrief</h1>
                <p className="hidden text-xs text-muted-foreground sm:block">
                  Document Intelligence
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <AccessibilityBar
                fontSize={fontSize}
                highContrast={highContrast}
                onToggleFontSize={onToggleFontSize}
                onToggleHighContrast={onToggleHighContrast}
              />
              <Button onClick={onUploadClick} className="gap-2" aria-label="Upload new document">
                <FileUp className="h-4 w-4" />
                <span className="hidden sm:inline">Upload</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
