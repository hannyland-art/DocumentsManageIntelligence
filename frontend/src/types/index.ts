export type {
  DocumentListItem,
  DocumentDetail,
  DocumentRecord,
  KeyEntity,
  Deadline,
  UploadUrlRequest,
  UploadUrlResponse,
  DocumentListResponse,
  DocumentDetailResponse,
  AskQuestionRequest,
  AskQuestionResponse,
  VoiceAnswerRequest,
} from "@shared/types";

export { DocumentStatus, DocType } from "@shared/types";

export type FontSize = "normal" | "large" | "xl";

export interface AccessibilityState {
  fontSize: FontSize;
  highContrast: boolean;
}
