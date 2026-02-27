import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  DYNAMO_PK_PREFIX,
  DYNAMO_SK_DOC_PREFIX,
  DYNAMO_SK_AUDIT_PREFIX,
} from "../../../../shared/constants";
import type { DocumentRecord } from "../../../../shared/types";
import { DocumentStatus } from "../../../../shared/types";

const dynamoClient = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  ...(process.env.DYNAMO_ENDPOINT && {
    endpoint: process.env.DYNAMO_ENDPOINT,
  }),
});

const docClient = DynamoDBDocumentClient.from(dynamoClient);

const DOCUMENTS_TABLE = process.env.DOCUMENTS_TABLE || "documents";
const AUDIT_TABLE = process.env.AUDIT_TABLE || "audit";

export const dynamoService = {
  async createDocument(doc: DocumentRecord): Promise<void> {
    const pk = `${DYNAMO_PK_PREFIX}${doc.userId}`;
    const sk = `${DYNAMO_SK_DOC_PREFIX}${doc.documentId}`;
    await docClient.send(
      new PutCommand({
        TableName: DOCUMENTS_TABLE,
        Item: {
          PK: pk,
          SK: sk,
          ...doc,
        },
      })
    );
  },

  async getDocument(userId: string, documentId: string): Promise<DocumentRecord | null> {
    const pk = `${DYNAMO_PK_PREFIX}${userId}`;
    const sk = `${DYNAMO_SK_DOC_PREFIX}${documentId}`;
    const result = await docClient.send(
      new GetCommand({
        TableName: DOCUMENTS_TABLE,
        Key: { PK: pk, SK: sk },
      })
    );
    const item = result.Item;
    if (!item) return null;
    return item as DocumentRecord;
  },

  async listDocuments(userId: string): Promise<DocumentRecord[]> {
    const pk = `${DYNAMO_PK_PREFIX}${userId}`;
    const result = await docClient.send(
      new QueryCommand({
        TableName: DOCUMENTS_TABLE,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues: {
          ":pk": pk,
          ":sk": DYNAMO_SK_DOC_PREFIX,
        },
      })
    );
    return (result.Items || []) as DocumentRecord[];
  },

  async updateDocumentStatus(
    userId: string,
    documentId: string,
    status: DocumentStatus,
    extra?: Record<string, unknown>
  ): Promise<void> {
    const pk = `${DYNAMO_PK_PREFIX}${userId}`;
    const sk = `${DYNAMO_SK_DOC_PREFIX}${documentId}`;
    const now = new Date().toISOString();

    const updates: string[] = ["#status = :status", "updatedAt = :now"];
    const exprNames: Record<string, string> = { "#status": "status" };
    const exprValues: Record<string, unknown> = { ":status": status, ":now": now };

    if (extra) {
      for (const [key, value] of Object.entries(extra)) {
        const nameKey = `#${key}`;
        const valueKey = `:${key}`;
        updates.push(`${nameKey} = ${valueKey}`);
        exprNames[nameKey] = key;
        exprValues[valueKey] = value;
      }
    }

    await docClient.send(
      new UpdateCommand({
        TableName: DOCUMENTS_TABLE,
        Key: { PK: pk, SK: sk },
        UpdateExpression: `SET ${updates.join(", ")}`,
        ExpressionAttributeNames: exprNames,
        ExpressionAttributeValues: exprValues,
      })
    );
  },

  async writeAuditLog(
    userId: string,
    action: string,
    documentId: string,
    input: unknown,
    output: unknown
  ): Promise<void> {
    const pk = `${DYNAMO_PK_PREFIX}${userId}`;
    const sk = `${DYNAMO_SK_AUDIT_PREFIX}${Date.now()}#${documentId}`;
    await docClient.send(
      new PutCommand({
        TableName: AUDIT_TABLE,
        Item: {
          PK: pk,
          SK: sk,
          action,
          documentId,
          input,
          output,
          timestamp: new Date().toISOString(),
        },
      })
    );
  },
};
