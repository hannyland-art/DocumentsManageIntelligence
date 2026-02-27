import { useState, useCallback, useRef } from "react";
import {
  getVoiceExplainUrl,
  getVoiceAnswerUrl,
} from "@/lib/api";

const API_HEADERS: HeadersInit = {
  "Content-Type": "application/json",
  "x-user-id": "demo-user",
};

export function useVoice() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const playExplanation = useCallback(async (documentId: string) => {
    stop();
    setIsLoading(true);
    try {
      const url = getVoiceExplainUrl(documentId);
      const res = await fetch(url, {
        method: "POST",
        headers: API_HEADERS,
      });
      if (!res.ok) throw new Error(`Voice explain failed: ${res.status}`);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const audio = new Audio(objectUrl);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(objectUrl);
        setIsPlaying(false);
        audioRef.current = null;
      };
      audio.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        setIsPlaying(false);
        audioRef.current = null;
      };
      await audio.play();
      setIsPlaying(true);
    } finally {
      setIsLoading(false);
    }
  }, [stop]);

  const playAnswer = useCallback(
    async (documentId: string, question: string, answer: string) => {
      stop();
      setIsLoading(true);
      try {
        const url = getVoiceAnswerUrl(documentId);
        const res = await fetch(url, {
          method: "POST",
          headers: API_HEADERS,
          body: JSON.stringify({ question, answer }),
        });
        if (!res.ok) throw new Error(`Voice answer failed: ${res.status}`);
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const audio = new Audio(objectUrl);
        audioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(objectUrl);
          setIsPlaying(false);
          audioRef.current = null;
        };
        audio.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          setIsPlaying(false);
          audioRef.current = null;
        };
        await audio.play();
        setIsPlaying(true);
      } finally {
        setIsLoading(false);
      }
    },
    [stop]
  );

  return {
    isPlaying,
    isLoading,
    playExplanation,
    playAnswer,
    stop,
  };
}
