import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { S3_UPLOAD_PREFIX } from "../../../../shared/constants";

const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  ...(process.env.S3_ENDPOINT && {
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: true,
  }),
});

const BUCKET = process.env.S3_BUCKET || "documents";

export const s3Service = {
  async generateUploadUrl(
    documentId: string,
    userId: string,
    contentType: string
  ): Promise<string> {
    const key = `${S3_UPLOAD_PREFIX}/${userId}/${documentId}`;
    const command = new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType,
    });
    const url = await getSignedUrl(s3Client, command, {
      expiresIn: 3600,
    });
    return url;
  },

  async downloadFile(s3Key: string): Promise<Buffer> {
    const result = await s3Client.send(
      new GetObjectCommand({
        Bucket: BUCKET,
        Key: s3Key,
      })
    );
    const body = result.Body;
    if (!body) throw new Error("Empty S3 response body");
    const chunks: Uint8Array[] = [];
    for await (const chunk of body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  },

  async uploadText(key: string, text: string): Promise<void> {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: Buffer.from(text, "utf-8"),
        ContentType: "text/plain; charset=utf-8",
      })
    );
  },
};
