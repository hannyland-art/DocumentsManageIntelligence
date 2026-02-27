# DocBrief - Document Intelligence Platform

A hackathon-quality document intelligence web app that uses **Amazon Nova 2 Lite** for OCR + document understanding and **Amazon Polly** (with Nova 2 Sonic upgrade path) for voice explanations.

Upload a PDF, JPG, or PNG and DocBrief will extract text, classify the document, identify key entities, and let you ask questions about it — with spoken answers.

## Architecture

```
┌─────────────┐     REST API      ┌──────────────┐
│   Frontend   │ ───────────────▸ │  BFF Service  │
│  React/Vite  │ ◂─────────────── │  Express.js   │
│  shadcn/ui   │                  └──────┬────────┘
└──────┬───────┘                         │
       │ presigned URL                   ├─▸ DynamoDB (metadata + audit)
       ▼                                 ├─▸ Bedrock Nova 2 Lite (Q&A)
┌──────────────┐    S3 Event     ┌──────┴────────┐
│   Amazon S3   │ ──── SQS ────▸ │  AI Worker     │
│  (documents)  │                │  Nova 2 Lite   │
└──────────────┘                 │  (OCR + NLU)   │
                                 └────────────────┘
```

**Services:**
- **Frontend** — React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **BFF** — Express.js REST API, handles uploads, Q&A, and voice
- **AI Worker** — Async document processing via SQS (production) or HTTP (local dev)
- **Infrastructure** — AWS CDK (TypeScript), ECS Fargate, S3, DynamoDB, SQS

## Prerequisites

- **Node.js** 20+
- **Docker** and **Docker Compose** (for local dev with LocalStack)
- **AWS CLI** configured (for Bedrock access — Nova 2 Lite and Polly)
- **AWS CDK CLI** (`npm install -g aws-cdk`) for deployment

## Quick Start (Local Development)

### 1. Clone and install dependencies

```bash
# Install all service dependencies
cd frontend && npm install && cd ..
cd services/bff && npm install && cd ../..
cd services/ai-worker && npm install && cd ../..
cd infra && npm install && cd ..
```

### 2. Set up environment

```bash
cp .env.example .env
# Edit .env with your AWS credentials (needed for Bedrock/Polly)
```

### 3. Run with Docker Compose

```bash
docker-compose up --build
```

This starts:
- **LocalStack** on port 4566 (S3, SQS, DynamoDB)
- **BFF** on port 3001
- **AI Worker** on port 3002
- **Frontend** (nginx) on port 8080

Open http://localhost:8080

### 4. Run without Docker (dev mode)

Terminal 1 — Start LocalStack:
```bash
docker run -d --name localstack -p 4566:4566 \
  -e SERVICES=s3,sqs,dynamodb \
  -v ./localstack-init:/etc/localstack/init/ready.d \
  localstack/localstack
```

Terminal 2 — BFF:
```bash
cd services/bff
export S3_ENDPOINT=http://localhost:4566
export DYNAMO_ENDPOINT=http://localhost:4566
export S3_BUCKET=docbrief-documents
export DOCUMENTS_TABLE=docbrief-documents
export AUDIT_TABLE=docbrief-audit
export AI_WORKER_URL=http://localhost:3002
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
npm run dev
```

Terminal 3 — AI Worker:
```bash
cd services/ai-worker
export AWS_ENDPOINT=http://localhost:4566
export S3_BUCKET=docbrief-documents
export DYNAMODB_TABLE=docbrief-documents
export WORKER_MODE=http
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
npm run dev
```

Terminal 4 — Frontend:
```bash
cd frontend
npm run dev
```

Open http://localhost:5173 (Vite dev server proxies /api to BFF)

> **Note:** Bedrock (Nova 2 Lite) and Polly calls require real AWS credentials.
> Set `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` for an IAM user/role
> with `bedrock:InvokeModel` and `polly:SynthesizeSpeech` permissions in us-east-1.

## AWS Deployment

### 1. Bootstrap CDK (one-time)

```bash
cd infra
cdk bootstrap aws://ACCOUNT_ID/us-east-1
```

### 2. Deploy

```bash
cd infra
cdk deploy --all
```

This creates:
- S3 bucket (encrypted, private)
- DynamoDB tables (documents + audit, on-demand billing)
- SQS queue with dead-letter queue
- S3 event notification → SQS
- ECS Fargate cluster with BFF + AI Worker services
- Application Load Balancer

### 3. Post-deploy

- Point your frontend build to the ALB URL
- Or deploy the frontend to CloudFront + S3

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/documents/upload-url` | Get presigned S3 upload URL |
| POST | `/api/documents/:id/confirm` | Confirm upload, trigger processing |
| GET | `/api/documents` | List all documents |
| GET | `/api/documents/:id` | Get document details |
| POST | `/api/documents/:id/ask` | Ask a question about a document |
| POST | `/api/voice/explain/:id` | Get spoken explanation (audio/mpeg) |
| POST | `/api/voice/answer/:id` | Get spoken answer (audio/mpeg) |

## DynamoDB Schema

**Table: docbrief-documents** (PK: `USER#<userId>`, SK: `DOC#<documentId>`)

Key attributes: `documentId`, `fileName`, `contentType`, `fileSize`, `s3Key`, `status` (UPLOADED/PROCESSING/READY/FAILED), `shortDescription`, `docType`, `language`, `keyEntities`, `actionRequired`, `deadlines`, `ocrTextS3Key`

**Table: docbrief-audit** (PK: `USER#<userId>`, SK: `AUDIT#<timestamp>#<docId>`)

Tracks: `action`, `documentId`, `input`, `output`, `timestamp`

## Document Processing Flow

1. **Upload**: Browser gets presigned URL from BFF → uploads directly to S3
2. **Confirm**: BFF sets status to PROCESSING, notifies AI Worker
3. **OCR + Understanding**: AI Worker calls Nova 2 Lite with the document image/PDF
4. **Structured Output**: Nova returns JSON with `doc_type`, `short_description`, `key_entities`, etc.
5. **Store**: Raw OCR text saved to S3, metadata saved to DynamoDB, status → READY
6. **Display**: Frontend polls for updates, shows results in detail panel

## Accessibility Features

- **Font size cycling**: Normal → Large → Extra Large (click A/A+/A++)
- **High contrast mode**: Toggle for improved readability
- **Keyboard navigation**: All interactive elements are keyboard-accessible
- **Status indicators**: Use both color and icons (colorblind-safe)
- **ARIA labels**: Screen reader support throughout

## AI Prompting

Document analysis uses strict JSON output with confidence scores:

```json
{
  "doc_type": "invoice",
  "short_description": "This is an electricity bill from January 2026.",
  "language": "en",
  "key_entities": [
    {"name": "Total Amount", "value": "$142.50", "confidence": 0.95},
    {"name": "Due Date", "value": "2026-02-15", "confidence": 0.9}
  ],
  "action_required": true,
  "deadlines": [{"date": "2026-02-15", "reason": "Payment due date"}],
  "raw_text": "..."
}
```

## Project Structure

```
├── frontend/          React + Vite + shadcn/ui
├── services/
│   ├── bff/           Express.js API gateway
│   └── ai-worker/     Async document processor
├── shared/            Shared TypeScript types
├── infra/             AWS CDK infrastructure
├── docker-compose.yml Local development stack
└── localstack-init/   LocalStack bootstrap scripts
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Radix UI |
| Backend | Node.js, Express.js, TypeScript |
| AI | Amazon Bedrock (Nova 2 Lite), Amazon Polly (TTS) |
| Storage | Amazon S3, Amazon DynamoDB |
| Messaging | Amazon SQS |
| Infrastructure | AWS CDK, ECS Fargate, ALB |
| Local Dev | Docker Compose, LocalStack |
