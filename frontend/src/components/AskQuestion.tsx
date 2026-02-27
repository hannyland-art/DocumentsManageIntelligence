import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceButton } from "./VoiceButton";
import { askQuestion } from "@/lib/api";
import { Loader2, Send } from "lucide-react";

interface AskQuestionProps {
  documentId: string;
  voiceIsPlaying: boolean;
  voiceIsLoading: boolean;
  onPlayAnswer: (documentId: string, question: string, answer: string) => void;
  onStopVoice: () => void;
}

export function AskQuestion({
  documentId,
  voiceIsPlaying,
  voiceIsLoading,
  onPlayAnswer,
  onStopVoice,
}: AskQuestionProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async () => {
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await askQuestion(documentId, question.trim());
      setAnswer(res.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get answer");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAsk();
    }
  };

  return (
    <div className="space-y-3">
      <label htmlFor="ask-input" className="text-acc-sm font-medium text-foreground">
        Ask a question about this document
      </label>
      <div className="flex gap-2">
        <Input
          id="ask-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g. What is the total amount?"
          disabled={loading}
          className="text-acc-base"
        />
        <Button onClick={handleAsk} disabled={loading || !question.trim()} size="icon" aria-label="Ask question">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-acc-sm text-destructive" role="alert">
          {error}
        </div>
      )}

      {answer && (
        <div className="space-y-2 rounded-md border bg-muted/50 p-4">
          <p className="text-acc-base text-foreground">{answer}</p>
          <VoiceButton
            isPlaying={voiceIsPlaying}
            isLoading={voiceIsLoading}
            onClick={() => onPlayAnswer(documentId, question, answer)}
            onStop={onStopVoice}
            label="Read answer aloud"
          />
        </div>
      )}
    </div>
  );
}
