import {
  BedrockRuntimeClient,
  ConverseCommand,
  type ContentBlock,
  type ImageBlock,
  type DocumentBlock,
} from "@aws-sdk/client-bedrock-runtime";
import type { NovaUnderstandingResult } from "../../../../shared/types";
import { DOCUMENT_UNDERSTANDING_PROMPT } from "../prompts/documentUnderstanding";

const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || "us-east-1",
});

const MODEL_ID = process.env.NOVA_LITE_MODEL_ID || "amazon.nova-2-lite-v1:0";

function getContentFormat(contentType: string): "jpeg" | "png" | "pdf" {
  const normalized = contentType.toLowerCase().split(";")[0].trim();
  if (normalized === "image/jpeg" || normalized === "image/jpg") return "jpeg";
  if (normalized === "image/png") return "png";
  if (normalized === "application/pdf") return "pdf";
  throw new Error(`Unsupported content type for document analysis: ${contentType}`);
}

function isImage(contentType: string): boolean {
  const normalized = contentType.toLowerCase().split(";")[0].trim();
  return normalized === "image/jpeg" || normalized === "image/jpg" || normalized === "image/png";
}

function parseJsonResponse(text: string): NovaUnderstandingResult {
  let jsonStr = text.trim();

  const codeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  }

  try {
    return JSON.parse(jsonStr) as NovaUnderstandingResult;
  } catch (err) {
    console.error("[nova] JSON parse error:", err);
    console.error("[nova] Raw response (first 500 chars):", text.substring(0, 500));
    throw new Error(`Failed to parse Nova response as JSON: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export async function analyzeDocument(
  fileBytes: Buffer,
  contentType: string
): Promise<NovaUnderstandingResult> {
  const format = getContentFormat(contentType);
  const bytes = new Uint8Array(fileBytes);

  const contentBlocks: ContentBlock[] = [
    { text: DOCUMENT_UNDERSTANDING_PROMPT },
  ];

  if (isImage(contentType)) {
    contentBlocks.push({
      image: {
        format,
        source: { bytes },
      } as ImageBlock,
    });
  } else {
    contentBlocks.push({
      document: {
        format,
        name: "uploaded-document",
        source: { bytes },
      } as DocumentBlock,
    });
  }

  const response = await bedrockClient.send(
    new ConverseCommand({
      modelId: MODEL_ID,
      messages: [
        {
          role: "user",
          content: contentBlocks,
        },
      ],
      inferenceConfig: {
        maxTokens: 4096,
        temperature: 0.1,
      },
    })
  );

  const output = response.output;
  if (!output?.message?.content?.[0]?.text) {
    throw new Error("No text in Bedrock Nova response");
  }

  const responseText = output.message.content[0].text;
  return parseJsonResponse(responseText);
}
