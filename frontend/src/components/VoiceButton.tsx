import { Button } from "@/components/ui/button";
import { Volume2, Loader2, Square } from "lucide-react";

interface VoiceButtonProps {
  isPlaying: boolean;
  isLoading: boolean;
  onClick: () => void;
  onStop: () => void;
  label?: string;
}

export function VoiceButton({
  isPlaying,
  isLoading,
  onClick,
  onStop,
  label = "Explain by voice",
}: VoiceButtonProps) {
  if (isLoading) {
    return (
      <Button variant="outline" disabled className="gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        Generating audio...
      </Button>
    );
  }

  if (isPlaying) {
    return (
      <Button variant="outline" onClick={onStop} className="gap-2" aria-label="Stop audio">
        <Square className="h-4 w-4" />
        Stop
      </Button>
    );
  }

  return (
    <Button variant="outline" onClick={onClick} className="gap-2" aria-label={label}>
      <Volume2 className="h-4 w-4" />
      {label}
    </Button>
  );
}
