import type { SQSDocumentMessage, NovaUnderstandingResult } from "./types";
import { DocumentStatus, DocType } from "./types";
import { S3_OCR_PREFIX } from "../../../shared/constants";
import { updateStatus, updateDocumentResults } from "./services/dynamo.service";
import { downloadFile, uploadText } from "./services/s3.service";
import { analyzeDocument } from "./services/nova.service";

function mapDocType(docType: string): DocType {
  const normalized = docType?.toLowerCase?.() || "other";
  if (normalized === "invoice") return DocType.INVOICE;
  if (normalized === "form") return DocType.FORM;
  if (normalized === "message") return DocType.MESSAGE;
  return DocType.OTHER;
}

export async function processDocument(msg: SQSDocumentMessage): Promise<void> {
  const { documentId, userId, s3Key, contentType } = msg;

  try {
    console.log(`[processor] documentId=${documentId} Starting processing`);

    // 1. Update status to PROCESSING
    await updateStatus(userId, documentId, DocumentStatus.PROCESSING);
    console.log(`[processor] documentId=${documentId} Status updated to PROCESSING`);

    // 2. Download file from S3
    const fileBytes = await downloadFile(s3Key);
    console.log(`[processor] documentId=${documentId} Downloaded ${fileBytes.length} bytes from S3`);

    // 3. Call Nova for OCR + understanding
    const result: NovaUnderstandingResult = await analyzeDocument(fileBytes, contentType);
    console.log(`[processor] documentId=${documentId} Nova analysis complete, doc_type=${result.doc_type}`);

    // 4. Upload raw_text to S3 if available
    let ocrTextS3Key: string | undefined;
    if (result.raw_text && result.raw_text.trim().length > 0) {
      ocrTextS3Key = `${S3_OCR_PREFIX}/${userId}/${documentId}.txt`;
      await uploadText(ocrTextS3Key, result.raw_text);
      console.log(`[processor] documentId=${documentId} Uploaded OCR text to ${ocrTextS3Key}`);
    }

    // 5. Update document in DynamoDB with extracted fields and status READY
    await updateDocumentResults(userId, documentId, {
      shortDescription: result.short_description,
      docType: mapDocType(result.doc_type),
      language: result.language,
      keyEntities: result.key_entities,
      actionRequired: result.action_required,
      deadlines: result.deadlines,
      ocrTextS3Key,
    });
    console.log(`[processor] documentId=${documentId} Processing complete, status=READY`);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error(`[processor] documentId=${documentId} Error:`, errorMessage);

    await updateStatus(userId, documentId, DocumentStatus.FAILED, errorMessage);
    throw err;
  }
}
