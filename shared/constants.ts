export const ALLOWED_CONTENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const DEFAULT_USER_ID = "demo-user";

export const S3_UPLOAD_PREFIX = "uploads";
export const S3_OCR_PREFIX = "ocr-text";

export const DYNAMO_PK_PREFIX = "USER#";
export const DYNAMO_SK_DOC_PREFIX = "DOC#";
export const DYNAMO_SK_AUDIT_PREFIX = "AUDIT#";
