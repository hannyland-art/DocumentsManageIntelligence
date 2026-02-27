import {
  BedrockRuntimeClient,
  ConverseCommand,
  Message,
} from "@aws-sdk/client-bedrock-runtime";

const modelId = process.env.NOVA_LITE_MODEL_ID || "amazon.nova-2-lite-v1:0";

const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || "us-east-1",
});

const SYSTEM_PROMPT =
  "You are a helpful document assistant. Answer questions based ONLY on the document text provided. Keep answers clear, concise, and friendly. If you cannot find the answer in the document, say so honestly.";

export const bedrockService = {
  async askDocumentQuestion(ocrText: string, question: string): Promise<string> {
    const userContent = `Document text:\n\n${ocrText}\n\nQuestion: ${question}`;
    const messages: Message[] = [
      {
        role: "user",
        content: [{ text: userContent }],
      },
    ];

    const response = await bedrockClient.send(
      new ConverseCommand({
        modelId,
        system: [{ text: SYSTEM_PROMPT }],
        messages,
      })
    );

    const output = response.output;
    if (!output || !output.message?.content?.[0]?.text) {
      throw new Error("No text in Bedrock response");
    }
    return output.message.content[0].text;
  },
};
