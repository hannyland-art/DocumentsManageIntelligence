import { Router, Request, Response } from "express";
import { ulid } from "ulid";
import { S3_UPLOAD_PREFIX } from "../../../../shared/constants";
import { DocumentStatus, AuditAction } from "../../../../shared/types";
import type { DocumentListItem } from "../../../../shared/types";
import { s3Service } from "../services/s3.service";
import { dynamoService } from "../services/dynamo.service";
import { bedrockService } from "../services/bedrock.service";
import { validateUpload } from "../middleware/validation";
import { auditLog } from "../middleware/audit";
const router = Router();

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] : val ?? "";
}

router.post("/upload-url", validateUpload, async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const { fileName, contentType, fileSize } = req.body;
    const documentId = ulid();

    const s3Key = `${S3_UPLOAD_PREFIX}/${userId}/${documentId}`;
    const uploadUrl = await s3Service.generateUploadUrl(
      documentId,
      userId,
      contentType
    );

    const now = new Date().toISOString();
    await dynamoService.createDocument({
      documentId,
      userId,
      fileName,
      contentType,
      fileSize: Number(fileSize),
      s3Key,
      status: DocumentStatus.UPLOADED,
      uploadDate: now,
      updatedAt: now,
    });

    res.json({ uploadUrl, documentId, s3Key });
  } catch (err) {
    console.error("[documents] upload-url error:", err);
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

router.post("/:id/confirm", async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const documentId = paramStr(req.params.id);

    const doc = await dynamoService.getDocument(userId, documentId);
    if (!doc) {
      res.status(404).json({ error: "Document not found" });
      return;
    }

    await dynamoService.updateDocumentStatus(
      userId,
      documentId,
      DocumentStatus.PROCESSING
    );

    const aiWorkerUrl = process.env.AI_WORKER_URL;
    if (aiWorkerUrl) {
      try {
        await fetch(`${aiWorkerUrl}/process`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentId,
            userId,
            s3Key: doc.s3Key,
            contentType: doc.contentType,
          }),
        });
      } catch (fetchErr) {
        console.warn("[documents] ai-worker notify failed:", fetchErr);
      }
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("[documents] confirm error:", err);
    res.status(500).json({ error: "Failed to confirm upload" });
  }
});

router.get("/", async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const records = await dynamoService.listDocuments(userId);
    const documents: DocumentListItem[] = records.map((r) => ({
      documentId: r.documentId,
      fileName: r.fileName,
      uploadDate: r.uploadDate,
      shortDescription: r.shortDescription,
      status: r.status,
      docType: r.docType,
    }));
    res.json({ documents });
  } catch (err) {
    console.error("[documents] list error:", err);
    res.status(500).json({ error: "Failed to list documents" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const documentId = paramStr(req.params.id);

    const document = await dynamoService.getDocument(userId, documentId);
    if (!document) {
      res.status(404).json({ error: "Document not found" });
      return;
    }
    res.json({ document });
  } catch (err) {
    console.error("[documents] get error:", err);
    res.status(500).json({ error: "Failed to get document" });
  }
});

router.post("/:id/ask", async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const documentId = paramStr(req.params.id);
    const { question } = req.body;

    if (!question || typeof question !== "string") {
      res.status(400).json({ error: "question is required" });
      return;
    }

    const document = await dynamoService.getDocument(userId, documentId);
    if (!document) {
      res.status(404).json({ error: "Document not found" });
      return;
    }

    let ocrText = "";
    if (document.ocrTextS3Key) {
      const buf = await s3Service.downloadFile(document.ocrTextS3Key);
      ocrText = buf.toString("utf-8");
    } else {
      ocrText = document.shortDescription || "No document text available.";
    }

    const answer = await bedrockService.askDocumentQuestion(ocrText, question);

    await auditLog(userId, AuditAction.ASK_QUESTION, documentId, { question }, { answer });

    res.json({ answer });
  } catch (err) {
    console.error("[documents] ask error:", err);
    res.status(500).json({ error: "Failed to answer question" });
  }
});

export const documentRoutes = router;
