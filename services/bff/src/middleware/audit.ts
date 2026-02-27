import { dynamoService } from "../services/dynamo.service";

export async function auditLog(
  userId: string,
  action: string,
  documentId: string,
  input: unknown,
  output: unknown
): Promise<void> {
  try {
    await dynamoService.writeAuditLog(userId, action, documentId, input, output);
  } catch (err) {
    console.error("[audit] DynamoDB write failed:", err);
  }
  // Dev-friendly console log
  console.log(`[audit] ${action} | userId=${userId} | docId=${documentId}`);
}
