import {
  SQSClient,
  ReceiveMessageCommand,
  DeleteMessageCommand,
} from "@aws-sdk/client-sqs";
import type { SQSDocumentMessage } from "./types";
import { processDocument } from "./processor";

const WORKER_MODE = process.env.WORKER_MODE || "http";
const WORKER_PORT = parseInt(process.env.WORKER_PORT || "3002", 10);
const SQS_QUEUE_URL = process.env.SQS_QUEUE_URL;
const WAIT_TIME_SECONDS = 20;

async function runSqsMode(): Promise<void> {
  if (!SQS_QUEUE_URL) {
    throw new Error("SQS_QUEUE_URL is required for SQS mode");
  }

  const sqsClient = new SQSClient({
    region: process.env.AWS_REGION || "us-east-1",
    ...(process.env.AWS_ENDPOINT && {
      endpoint: process.env.AWS_ENDPOINT,
    }),
  });

  console.log("[worker] SQS mode: polling queue", SQS_QUEUE_URL);

  while (true) {
    try {
      const result = await sqsClient.send(
        new ReceiveMessageCommand({
          QueueUrl: SQS_QUEUE_URL,
          MaxNumberOfMessages: 10,
          WaitTimeSeconds: WAIT_TIME_SECONDS,
          VisibilityTimeout: 60,
        })
      );

      const messages = result.Messages || [];
      for (const msg of messages) {
        const messageId = msg.MessageId || "unknown";
        try {
          const body = JSON.parse(msg.Body || "{}") as SQSDocumentMessage;
          await processDocument(body);
          await sqsClient.send(
            new DeleteMessageCommand({
              QueueUrl: SQS_QUEUE_URL,
              ReceiptHandle: msg.ReceiptHandle!,
            })
          );
          console.log(`[worker] Message ${messageId} processed and deleted`);
        } catch (err) {
          console.error(`[worker] Failed to process message ${messageId}:`, err);
          // Do not delete - message will return to queue after visibility timeout
        }
      }
    } catch (err) {
      console.error("[worker] SQS poll error:", err);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

async function runHttpMode(): Promise<void> {
  const express = await import("express");
  const app = express.default();
  app.use(express.json());

  app.post("/process", async (req, res) => {
    const { documentId, userId, s3Key, contentType } = req.body;

    if (!documentId || !userId || !s3Key || !contentType) {
      res.status(400).json({
        error: "Missing required fields: documentId, userId, s3Key, contentType",
      });
      return;
    }

    try {
      await processDocument({ documentId, userId, s3Key, contentType });
      res.status(200).json({ success: true });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error("[worker] HTTP /process error:", errorMessage);
      res.status(500).json({ error: errorMessage });
    }
  });

  app.listen(WORKER_PORT, () => {
    console.log(`[worker] HTTP mode: listening on port ${WORKER_PORT}`);
  });
}

async function main(): Promise<void> {
  if (WORKER_MODE === "sqs") {
    await runSqsMode();
  } else {
    await runHttpMode();
  }
}

main().catch((err) => {
  console.error("[worker] Fatal error:", err);
  process.exit(1);
});
