import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Eye, Type } from "lucide-react";
import type { FontSize } from "@/types";

interface AccessibilityBarProps {
  fontSize: FontSize;
  highContrast: boolean;
  onToggleFontSize: () => void;
  onToggleHighContrast: () => void;
}

const fontSizeLabels: Record<FontSize, string> = {
  normal: "A",
  large: "A+",
  xl: "A++",
};

export function AccessibilityBar({
  fontSize,
  highContrast,
  onToggleFontSize,
  onToggleHighContrast,
}: AccessibilityBarProps) {
  return (
    <div className="flex items-center gap-3" role="toolbar" aria-label="Accessibility settings">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleFontSize}
            aria-label={`Font size: ${fontSize}. Click to cycle.`}
            className="min-w-[3rem] font-bold"
          >
            <Type className="mr-1 h-4 w-4" />
            {fontSizeLabels[fontSize]}
          </Button>
        </TooltipTrigger>
        <TooltipContent>Change text size ({fontSize})</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-muted-foreground" />
            <Switch
              checked={highContrast}
              onCheckedChange={onToggleHighContrast}
              aria-label="Toggle high contrast mode"
            />
            <span className="text-acc-sm text-muted-foreground sr-only sm:not-sr-only">
              Contrast
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          {highContrast ? "Disable" : "Enable"} high contrast
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
