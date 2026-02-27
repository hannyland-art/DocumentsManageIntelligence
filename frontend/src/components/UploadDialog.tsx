import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { requestUploadUrl, uploadFileToS3, confirmUpload } from "@/lib/api";
import { Upload, FileText, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete: () => void;
}

type UploadState = "idle" | "uploading" | "success" | "error";

const ACCEPTED_TYPES: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};

const MAX_SIZE = 10 * 1024 * 1024;

export function UploadDialog({ open, onOpenChange, onUploadComplete }: UploadDialogProps) {
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [fileName, setFileName] = useState("");

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      setFileName(file.name);
      setUploadState("uploading");
      setErrorMsg("");

      try {
        const { uploadUrl, documentId } = await requestUploadUrl({
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
        });

        await uploadFileToS3(uploadUrl, file);
        await confirmUpload(documentId);

        setUploadState("success");
        setTimeout(() => {
          onUploadComplete();
          onOpenChange(false);
          setUploadState("idle");
          setFileName("");
        }, 1500);
      } catch (err) {
        setUploadState("error");
        setErrorMsg(err instanceof Error ? err.message : "Upload failed");
      }
    },
    [onOpenChange, onUploadComplete]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: MAX_SIZE,
    multiple: false,
    disabled: uploadState === "uploading",
  });

  const handleClose = (val: boolean) => {
    if (uploadState === "uploading") return;
    onOpenChange(val);
    if (!val) {
      setUploadState("idle");
      setErrorMsg("");
      setFileName("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-acc-xl">Upload Document</DialogTitle>
          <DialogDescription className="text-acc-base">
            Upload a PDF, JPG, or PNG file (up to 10 MB). We'll analyze it automatically.
          </DialogDescription>
        </DialogHeader>

        <div
          {...getRootProps()}
          className={`
            mt-4 flex min-h-[200px] cursor-pointer flex-col items-center justify-center
            rounded-lg border-2 border-dashed p-8 text-center transition-colors
            ${isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"}
            ${uploadState === "uploading" ? "pointer-events-none opacity-60" : ""}
          `}
          role="button"
          aria-label="Drop zone for file upload"
          tabIndex={0}
        >
          <input {...getInputProps()} />

          {uploadState === "idle" && (
            <>
              <Upload className="mb-4 h-10 w-10 text-muted-foreground" />
              <p className="text-acc-base font-medium">
                {isDragActive ? "Drop the file here..." : "Drag & drop a file here"}
              </p>
              <p className="mt-1 text-acc-sm text-muted-foreground">or click to browse</p>
              <p className="mt-3 text-acc-sm text-muted-foreground">
                PDF, JPG, or PNG up to 10 MB
              </p>
            </>
          )}

          {uploadState === "uploading" && (
            <>
              <Loader2 className="mb-4 h-10 w-10 animate-spin text-primary" />
              <p className="text-acc-base font-medium">Uploading {fileName}...</p>
              <p className="mt-1 text-acc-sm text-muted-foreground">Please wait</p>
            </>
          )}

          {uploadState === "success" && (
            <>
              <CheckCircle2 className="mb-4 h-10 w-10 text-green-500" />
              <p className="text-acc-base font-medium">Upload complete!</p>
              <p className="mt-1 text-acc-sm text-muted-foreground">
                Processing will begin shortly
              </p>
            </>
          )}

          {uploadState === "error" && (
            <>
              <AlertCircle className="mb-4 h-10 w-10 text-destructive" />
              <p className="text-acc-base font-medium text-destructive">Upload failed</p>
              <p className="mt-1 text-acc-sm text-muted-foreground">{errorMsg}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={(e) => { e.stopPropagation(); setUploadState("idle"); }}>
                Try again
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
