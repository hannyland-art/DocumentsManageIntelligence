import { useState, useEffect, useCallback } from "react";
import * as api from "@/lib/api";
import type { DocumentListItem, DocumentDetail } from "@/types";
import { DocumentStatus } from "@/types";

const POLL_INTERVAL_MS = 5000;

export function useDocuments() {
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDocument, setSelectedDocument] =
    useState<DocumentDetail | null>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      setError(null);
      const list = await api.getDocuments();
      setDocuments(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch documents");
    } finally {
      setLoading(false);
    }
  }, []);

  const selectDocument = useCallback(async (id: string) => {
    try {
      setError(null);
      const doc = await api.getDocument(id);
      setSelectedDocument(doc);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch document");
    }
  }, []);

  const closeDetail = useCallback(() => {
    setSelectedDocument(null);
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    const hasPending = documents.some(
      (d) =>
        d.status === DocumentStatus.UPLOADED ||
        d.status === DocumentStatus.PROCESSING
    );
    if (!hasPending) return;

    const interval = setInterval(fetchDocuments, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [documents, fetchDocuments]);

  return {
    documents,
    loading,
    error,
    selectedDocument,
    selectDocument,
    closeDetail,
    fetchDocuments,
  };
}
