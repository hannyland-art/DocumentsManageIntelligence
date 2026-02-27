import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "./StatusBadge";
import { VoiceButton } from "./VoiceButton";
import { AskQuestion } from "./AskQuestion";
import type { DocumentDetail } from "@/types";
import { DocumentStatus } from "@/types";
import {
  Calendar,
  FileType2,
  Globe,
  AlertTriangle,
  Tag,
  Clock,
  Loader2,
} from "lucide-react";

interface DetailsPanelProps {
  document: DocumentDetail | null;
  open: boolean;
  onClose: () => void;
  voiceIsPlaying: boolean;
  voiceIsLoading: boolean;
  onPlayExplanation: (documentId: string) => void;
  onPlayAnswer: (documentId: string, question: string, answer: string) => void;
  onStopVoice: () => void;
  isLoadingDetail: boolean;
}

export function DetailsPanel({
  document: doc,
  open,
  onClose,
  voiceIsPlaying,
  voiceIsLoading,
  onPlayExplanation,
  onPlayAnswer,
  onStopVoice,
  isLoadingDetail,
}: DetailsPanelProps) {
  return (
    <Sheet open={open} onOpenChange={(val) => !val && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-lg">
        {isLoadingDetail ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !doc ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            No document selected
          </div>
        ) : (
          <>
            <SheetHeader>
              <SheetTitle className="text-acc-xl pr-8">{doc.fileName}</SheetTitle>
              <SheetDescription className="flex items-center gap-2 text-acc-sm">
                <StatusBadge status={doc.status} />
                <span className="text-muted-foreground">
                  Uploaded {new Date(doc.uploadDate).toLocaleDateString()}
                </span>
              </SheetDescription>
            </SheetHeader>

            <ScrollArea className="mt-6 h-[calc(100vh-10rem)]">
              <div className="space-y-6 pr-4">
                {/* Description */}
                {doc.shortDescription && (
                  <section>
                    <h3 className="mb-2 text-acc-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      Summary
                    </h3>
                    <p className="text-acc-base leading-relaxed">{doc.shortDescription}</p>
                    {doc.status === DocumentStatus.READY && (
                      <div className="mt-3">
                        <VoiceButton
                          isPlaying={voiceIsPlaying}
                          isLoading={voiceIsLoading}
                          onClick={() => onPlayExplanation(doc.documentId)}
                          onStop={onStopVoice}
                          label="Explain by voice"
                        />
                      </div>
                    )}
                  </section>
                )}

                <Separator />

                {/* Metadata */}
                <section className="space-y-3">
                  <h3 className="text-acc-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Document Info
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {doc.docType && (
                      <div className="flex items-center gap-2 text-acc-sm">
                        <FileType2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Type:</span>
                        <Badge variant="outline" className="capitalize">{doc.docType}</Badge>
                      </div>
                    )}
                    {doc.language && (
                      <div className="flex items-center gap-2 text-acc-sm">
                        <Globe className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Language:</span>
                        <span className="uppercase">{doc.language}</span>
                      </div>
                    )}
                    {doc.actionRequired !== undefined && (
                      <div className="col-span-2 flex items-center gap-2 text-acc-sm">
                        <AlertTriangle className={`h-4 w-4 ${doc.actionRequired ? "text-orange-500" : "text-muted-foreground"}`} />
                        <span>
                          {doc.actionRequired
                            ? "Action required"
                            : "No action needed"}
                        </span>
                      </div>
                    )}
                  </div>
                </section>

                {/* Key Entities */}
                {doc.keyEntities && doc.keyEntities.length > 0 && (
                  <>
                    <Separator />
                    <section>
                      <h3 className="mb-2 text-acc-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Key Information
                      </h3>
                      <div className="space-y-2">
                        {doc.keyEntities.map((entity, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-acc-sm text-muted-foreground">{entity.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-acc-base font-medium">{entity.value}</span>
                              {entity.confidence < 0.7 && (
                                <span className="text-xs text-orange-500" title="Lower confidence">
                                  ~{Math.round(entity.confidence * 100)}%
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                )}

                {/* Deadlines */}
                {doc.deadlines && doc.deadlines.length > 0 && (
                  <>
                    <Separator />
                    <section>
                      <h3 className="mb-2 text-acc-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Deadlines
                      </h3>
                      <div className="space-y-2">
                        {doc.deadlines.map((dl, i) => (
                          <div key={i} className="flex items-start gap-2 rounded-md border bg-orange-50 px-3 py-2 dark:bg-orange-950/20">
                            <Clock className="mt-0.5 h-4 w-4 text-orange-500" />
                            <div>
                              <div className="flex items-center gap-2">
                                <Calendar className="h-3.5 w-3.5" />
                                <span className="text-acc-sm font-medium">{dl.date}</span>
                              </div>
                              <p className="text-acc-sm text-muted-foreground">{dl.reason}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                )}

                {/* Error */}
                {doc.status === DocumentStatus.FAILED && doc.errorMessage && (
                  <>
                    <Separator />
                    <section>
                      <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-acc-sm text-destructive">
                        <strong>Error:</strong> {doc.errorMessage}
                      </div>
                    </section>
                  </>
                )}

                {/* Ask Question */}
                {doc.status === DocumentStatus.READY && (
                  <>
                    <Separator />
                    <section>
                      <AskQuestion
                        documentId={doc.documentId}
                        voiceIsPlaying={voiceIsPlaying}
                        voiceIsLoading={voiceIsLoading}
                        onPlayAnswer={onPlayAnswer}
                        onStopVoice={onStopVoice}
                      />
                    </section>
                  </>
                )}

                <div className="h-8" />
              </div>
            </ScrollArea>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
