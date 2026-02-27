import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  DYNAMO_PK_PREFIX,
  DYNAMO_SK_DOC_PREFIX,
} from "../../../../shared/constants";
import type { DocumentRecord } from "../../../../shared/types";
import { DocumentStatus } from "../../../../shared/types";

const dynamoClient = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  ...(process.env.AWS_ENDPOINT && {
    endpoint: process.env.AWS_ENDPOINT,
  }),
});

const docClient = DynamoDBDocumentClient.from(dynamoClient);
const TABLE_NAME = process.env.DYNAMODB_TABLE || "docbrief-documents";

export async function updateStatus(
  userId: string,
  documentId: string,
  status: string,
  errorMessage?: string
): Promise<void> {
  const pk = `${DYNAMO_PK_PREFIX}${userId}`;
  const sk = `${DYNAMO_SK_DOC_PREFIX}${documentId}`;
  const now = new Date().toISOString();

  const updates: string[] = ["#status = :status", "updatedAt = :now"];
  const exprNames: Record<string, string> = { "#status": "status" };
  const exprValues: Record<string, unknown> = {
    ":status": status,
    ":now": now,
  };

  if (errorMessage !== undefined) {
    updates.push("errorMessage = :errorMessage");
    exprValues[":errorMessage"] = errorMessage;
  }

  await docClient.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { PK: pk, SK: sk },
      UpdateExpression: `SET ${updates.join(", ")}`,
      ExpressionAttributeNames: exprNames,
      ExpressionAttributeValues: exprValues,
    })
  );
}

export async function updateDocumentResults(
  userId: string,
  documentId: string,
  results: Partial<DocumentRecord>
): Promise<void> {
  const pk = `${DYNAMO_PK_PREFIX}${userId}`;
  const sk = `${DYNAMO_SK_DOC_PREFIX}${documentId}`;
  const now = new Date().toISOString();

  const setUpdates: string[] = [
    "shortDescription = :shortDescription",
    "docType = :docType",
    "#lang = :language",
    "keyEntities = :keyEntities",
    "actionRequired = :actionRequired",
    "deadlines = :deadlines",
    "ocrTextS3Key = :ocrTextS3Key",
    "#status = :status",
    "updatedAt = :now",
  ];
  const exprNames: Record<string, string> = { "#status": "status", "#lang": "language" };
  const exprValues: Record<string, unknown> = {
    ":shortDescription": results.shortDescription ?? null,
    ":docType": results.docType ?? null,
    ":language": results.language ?? null,
    ":keyEntities": results.keyEntities ?? null,
    ":actionRequired": results.actionRequired ?? false,
    ":deadlines": results.deadlines ?? null,
    ":ocrTextS3Key": results.ocrTextS3Key ?? null,
    ":status": DocumentStatus.READY,
    ":now": now,
  };

  await docClient.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { PK: pk, SK: sk },
      UpdateExpression: `SET ${setUpdates.join(", ")} REMOVE errorMessage`,
      ExpressionAttributeNames: exprNames,
      ExpressionAttributeValues: exprValues,
    })
  );
}
