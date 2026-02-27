import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { StorageConstruct } from "./storage.stack";
import { EventsConstruct } from "./events.stack";
import { ComputeConstruct } from "./compute.stack";

export class DocBriefStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const storage = new StorageConstruct(this, "Storage");

    const events = new EventsConstruct(this, "Events", {
      bucket: storage.bucket,
    });

    new ComputeConstruct(this, "Compute", {
      bucket: storage.bucket,
      documentsTable: storage.documentsTable,
      auditTable: storage.auditTable,
      processingQueue: events.processingQueue,
    });

    new cdk.CfnOutput(this, "BucketName", {
      value: storage.bucket.bucketName,
    });

    new cdk.CfnOutput(this, "DocumentsTableName", {
      value: storage.documentsTable.tableName,
    });

    new cdk.CfnOutput(this, "QueueUrl", {
      value: events.processingQueue.queueUrl,
    });
  }
}
