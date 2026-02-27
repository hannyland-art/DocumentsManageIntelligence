#!/bin/bash
set -e

echo "Creating S3 bucket..."
awslocal s3 mb s3://docbrief-documents

echo "Creating SQS queue..."
awslocal sqs create-queue --queue-name docbrief-queue

echo "Creating DynamoDB documents table..."
awslocal dynamodb create-table \
  --table-name docbrief-documents \
  --attribute-definitions \
    AttributeName=PK,AttributeType=S \
    AttributeName=SK,AttributeType=S \
  --key-schema \
    AttributeName=PK,KeyType=HASH \
    AttributeName=SK,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST

echo "Creating DynamoDB audit table..."
awslocal dynamodb create-table \
  --table-name docbrief-audit \
  --attribute-definitions \
    AttributeName=PK,AttributeType=S \
    AttributeName=SK,AttributeType=S \
  --key-schema \
    AttributeName=PK,KeyType=HASH \
    AttributeName=SK,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST

echo "LocalStack initialization complete!"
