import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DocumentTable } from "@/components/DocumentTable";
import { DetailsPanel } from "@/components/DetailsPanel";
import { UploadDialog } from "@/components/UploadDialog";
import { useDocuments } from "@/hooks/useDocuments";
import { useVoice } from "@/hooks/useVoice";
import { useAccessibility } from "@/hooks/useAccessibility";
import { Loader2 } from "lucide-react";

export default function App() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const {
    documents,
    loading,
    error,
    selectedDocument,
    selectDocument,
    closeDetail,
    fetchDocuments,
  } = useDocuments();
  const { isPlaying, isLoading: voiceLoading, playExplanation, playAnswer, stop } = useVoice();
  const { fontSize, highContrast, toggleFontSize, toggleHighContrast } = useAccessibility();

  const [detailLoading, setDetailLoading] = useState(false);

  const handleSelect = async (id: string) => {
    setDetailLoading(true);
    await selectDocument(id);
    setDetailLoading(false);
  };

  return (
    <AppShell
      fontSize={fontSize}
      highContrast={highContrast}
      onToggleFontSize={toggleFontSize}
      onToggleHighContrast={toggleHighContrast}
      onUploadClick={() => setUploadOpen(true)}
    >
      {/* Loading state */}
      {loading && documents.length === 0 && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="mx-auto max-w-md rounded-md border border-destructive/50 bg-destructive/10 p-4 text-center text-acc-base text-destructive" role="alert">
          <p className="font-medium">Failed to load documents</p>
          <p className="mt-1 text-acc-sm">{error}</p>
        </div>
      )}

      {/* Document table */}
      {(!loading || documents.length > 0) && (
        <DocumentTable
          documents={documents}
          onSelect={handleSelect}
          selectedId={selectedDocument?.documentId}
        />
      )}

      {/* Detail panel */}
      <DetailsPanel
        document={selectedDocument}
        open={!!selectedDocument || detailLoading}
        onClose={closeDetail}
        voiceIsPlaying={isPlaying}
        voiceIsLoading={voiceLoading}
        onPlayExplanation={playExplanation}
        onPlayAnswer={playAnswer}
        onStopVoice={stop}
        isLoadingDetail={detailLoading}
      />

      {/* Upload dialog */}
      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploadComplete={fetchDocuments}
      />
    </AppShell>
  );
}
