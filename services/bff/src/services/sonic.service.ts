import {
  PollyClient,
  SynthesizeSpeechCommand,
} from "@aws-sdk/client-polly";

// TODO: Nova 2 Sonic bidirectional streaming is the production upgrade path for TTS
// For hackathon MVP, use Amazon Polly as the reliable TTS path (simpler API)
const pollyClient = new PollyClient({
  region: process.env.AWS_REGION || "us-east-1",
});

export const sonicService = {
  async generateSpeech(text: string): Promise<Buffer> {
    const result = await pollyClient.send(
      new SynthesizeSpeechCommand({
        Engine: "generative",
        VoiceId: "Ruth",
        OutputFormat: "mp3",
        Text: text,
      })
    );
    const stream = result.AudioStream;
    if (!stream) throw new Error("No audio stream from Polly");
    const chunks: Uint8Array[] = [];
    for await (const chunk of stream as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  },
};
