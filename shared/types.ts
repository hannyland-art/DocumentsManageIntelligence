export enum DocumentStatus {
  UPLOADED = "UPLOADED",
  PROCESSING = "PROCESSING",
  READY = "READY",
  FAILED = "FAILED",
}

export enum DocType {
  INVOICE = "invoice",
  FORM = "form",
  MESSAGE = "message",
  OTHER = "other",
}

export enum AuditAction {
  OCR_PROCESS = "OCR_PROCESS",
  ASK_QUESTION = "ASK_QUESTION",
  VOICE_EXPLAIN = "VOICE_EXPLAIN",
  VOICE_ANSWER = "VOICE_ANSWER",
}

export interface KeyEntity {
  name: string;
  value: string;
  confidence: number;
}

export interface Deadline {
  date: string;
  reason: string;
}

export interface DocumentRecord {
  documentId: string;
  userId: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  s3Key: string;
  ocrTextS3Key?: string;
  status: DocumentStatus;
  shortDescription?: string;
  docType?: DocType;
  language?: string;
  keyEntities?: KeyEntity[];
  actionRequired?: boolean;
  deadlines?: Deadline[];
  errorMessage?: string;
  uploadDate: string;
  updatedAt: string;
}

export interface DocumentListItem {
  documentId: string;
  fileName: string;
  uploadDate: string;
  shortDescription?: string;
  status: DocumentStatus;
  docType?: DocType;
}

export interface DocumentDetail extends DocumentRecord {}

// --- API Request / Response contracts ---

export interface UploadUrlRequest {
  fileName: string;
  contentType: string;
  fileSize: number;
}

export interface UploadUrlResponse {
  uploadUrl: string;
  documentId: string;
  s3Key: string;
}

export interface DocumentListResponse {
  documents: DocumentListItem[];
}

export interface DocumentDetailResponse {
  document: DocumentDetail;
}

export interface AskQuestionRequest {
  question: string;
}

export interface AskQuestionResponse {
  answer: string;
}

export interface VoiceAnswerRequest {
  question: string;
  answer: string;
}

export interface NovaUnderstandingResult {
  doc_type: string;
  short_description: string;
  language: string;
  key_entities: KeyEntity[];
  action_required: boolean;
  deadlines: Deadline[];
  raw_text: string;
}

export interface SQSDocumentMessage {
  documentId: string;
  userId: string;
  s3Key: string;
  contentType: string;
}
