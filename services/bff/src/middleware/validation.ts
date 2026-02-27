import { Request, Response, NextFunction } from "express";
import { ALLOWED_CONTENT_TYPES, MAX_FILE_SIZE } from "../../../../shared/constants";

export function validateUpload(req: Request, res: Response, next: NextFunction): void {
  const { contentType, fileSize, fileName } = req.body;

  if (!contentType || !ALLOWED_CONTENT_TYPES.includes(contentType)) {
    res.status(400).json({
      error: `Invalid contentType. Allowed: ${ALLOWED_CONTENT_TYPES.join(", ")}`,
    });
    return;
  }

  const size = Number(fileSize);
  if (isNaN(size) || size <= 0 || size > MAX_FILE_SIZE) {
    res.status(400).json({
      error: `Invalid fileSize. Must be between 1 and ${MAX_FILE_SIZE} bytes.`,
    });
    return;
  }

  if (typeof fileName !== "string" || !fileName.trim()) {
    res.status(400).json({ error: "fileName must be a non-empty string." });
    return;
  }

  next();
}
