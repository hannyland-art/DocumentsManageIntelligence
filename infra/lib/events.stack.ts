import * as cdk from "aws-cdk-lib";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3n from "aws-cdk-lib/aws-s3-notifications";
import { Construct } from "constructs";

export class EventsConstruct extends Construct {
  public readonly processingQueue: sqs.Queue;

  constructor(scope: Construct, id: string, props: { bucket: s3.Bucket }) {
    super(scope, id);

    const dlq = new sqs.Queue(this, "ProcessingDLQ", {
      queueName: "docbrief-processing-dlq",
      retentionPeriod: cdk.Duration.days(14),
    });

    this.processingQueue = new sqs.Queue(this, "ProcessingQueue", {
      queueName: "docbrief-queue",
      visibilityTimeout: cdk.Duration.minutes(5),
      receiveMessageWaitTime: cdk.Duration.seconds(20),
      deadLetterQueue: {
        queue: dlq,
        maxReceiveCount: 3,
      },
    });

    props.bucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.SqsDestination(this.processingQueue),
      { prefix: "uploads/" }
    );
  }
}
