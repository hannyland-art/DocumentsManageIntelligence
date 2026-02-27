import type {
  DocumentListItem,
  DocumentDetail,
  UploadUrlRequest,
  UploadUrlResponse,
  AskQuestionResponse,
} from "@/types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

function getHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    "x-user-id": "demo-user",
  };
}

async function fetchApi<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function getDocuments(): Promise<DocumentListItem[]> {
  const data = await fetchApi<{ documents: DocumentListItem[] }>(
    "/api/documents"
  );
  return data.documents;
}

export async function getDocument(id: string): Promise<DocumentDetail> {
  const data = await fetchApi<{ document: DocumentDetail }>(
    `/api/documents/${id}`
  );
  return data.document;
}

export async function requestUploadUrl(
  req: UploadUrlRequest
): Promise<UploadUrlResponse> {
  return fetchApi<UploadUrlResponse>("/api/documents/upload-url", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function uploadFileToS3(url: string, file: File): Promise<void> {
  const res = await fetch(url, {
    method: "PUT",
    body: file,
    headers: {
      "Content-Type": file.type,
    },
  });
  if (!res.ok) {
    throw new Error(`Upload failed: ${res.status} ${res.statusText}`);
  }
}

export async function confirmUpload(documentId: string): Promise<void> {
  await fetchApi(`/api/documents/${documentId}/confirm`, {
    method: "POST",
  });
}

export async function askQuestion(
  documentId: string,
  question: string
): Promise<AskQuestionResponse> {
  return fetchApi<AskQuestionResponse>(`/api/documents/${documentId}/ask`, {
    method: "POST",
    body: JSON.stringify({ question }),
  });
}

export function getVoiceExplainUrl(documentId: string): string {
  return `${BASE_URL}/api/voice/explain/${documentId}`;
}

export function getVoiceAnswerUrl(documentId: string): string {
  return `${BASE_URL}/api/voice/answer/${documentId}`;
}
