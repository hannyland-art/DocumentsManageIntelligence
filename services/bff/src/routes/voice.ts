import { Router, Request, Response } from "express";
import { AuditAction } from "../../../../shared/types";
import { dynamoService } from "../services/dynamo.service";
import { sonicService } from "../services/sonic.service";
import { auditLog } from "../middleware/audit";

const router = Router();

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] : val ?? "";
}

router.post("/explain/:documentId", async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const documentId = paramStr(req.params.documentId);

    const document = await dynamoService.getDocument(userId, documentId);
    if (!document) {
      res.status(404).json({ error: "Document not found" });
      return;
    }

    const text =
      document.shortDescription || "No description available for this document.";
    const audio = await sonicService.generateSpeech(text);

    await auditLog(
      userId,
      AuditAction.VOICE_EXPLAIN,
      documentId,
      {},
      { length: audio.length }
    );

    res.set("Content-Type", "audio/mpeg");
    res.send(audio);
  } catch (err) {
    console.error("[voice] explain error:", err);
    res.status(500).json({ error: "Failed to generate explanation audio" });
  }
});

router.post("/answer/:documentId", async (req: Request, res: Response) => {
  try {
    const userId = req.userId;
    const documentId = paramStr(req.params.documentId);
    const { question, answer } = req.body;

    if (!answer || typeof answer !== "string") {
      res.status(400).json({ error: "answer is required" });
      return;
    }

    const document = await dynamoService.getDocument(userId, documentId);
    if (!document) {
      res.status(404).json({ error: "Document not found" });
      return;
    }

    const audio = await sonicService.generateSpeech(answer);

    await auditLog(
      userId,
      AuditAction.VOICE_ANSWER,
      documentId,
      { question },
      { length: audio.length }
    );

    res.set("Content-Type", "audio/mpeg");
    res.send(audio);
  } catch (err) {
    console.error("[voice] answer error:", err);
    res.status(500).json({ error: "Failed to generate answer audio" });
  }
});

export const voiceRoutes = router;
