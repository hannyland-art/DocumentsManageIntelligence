import * as cdk from "aws-cdk-lib";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as ecsPatterns from "aws-cdk-lib/aws-ecs-patterns";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as sqs from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";

interface ComputeProps {
  bucket: s3.Bucket;
  documentsTable: dynamodb.Table;
  auditTable: dynamodb.Table;
  processingQueue: sqs.Queue;
}

export class ComputeConstruct extends Construct {
  constructor(scope: Construct, id: string, props: ComputeProps) {
    super(scope, id);

    const vpc = new ec2.Vpc(this, "Vpc", { maxAzs: 2, natGateways: 1 });
    const cluster = new ecs.Cluster(this, "Cluster", { vpc });

    const bedrockPolicy = new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
      resources: ["*"],
    });

    const pollyPolicy = new iam.PolicyStatement({
      actions: ["polly:SynthesizeSpeech"],
      resources: ["*"],
    });

    // --- BFF Service ---
    const bffService = new ecsPatterns.ApplicationLoadBalancedFargateService(
      this,
      "BffService",
      {
        cluster,
        cpu: 512,
        memoryLimitMiB: 1024,
        desiredCount: 1,
        taskImageOptions: {
          image: ecs.ContainerImage.fromAsset(".", {
            file: "services/bff/Dockerfile",
          }),
          containerPort: 3001,
          environment: {
            BFF_PORT: "3001",
            AWS_REGION: cdk.Stack.of(this).region,
            S3_BUCKET: props.bucket.bucketName,
            DOCUMENTS_TABLE: props.documentsTable.tableName,
            AUDIT_TABLE: props.auditTable.tableName,
            NOVA_LITE_MODEL_ID: "amazon.nova-2-lite-v1:0",
            NOVA_SONIC_MODEL_ID: "amazon.nova-2-sonic-v1:0",
          },
          logDriver: ecs.LogDrivers.awsLogs({
            logGroup: new logs.LogGroup(this, "BffLogs", {
              logGroupName: "/docbrief/bff",
              retention: logs.RetentionDays.ONE_WEEK,
              removalPolicy: cdk.RemovalPolicy.DESTROY,
            }),
            streamPrefix: "bff",
          }),
        },
        publicLoadBalancer: true,
      }
    );

    props.bucket.grantReadWrite(bffService.taskDefinition.taskRole);
    props.documentsTable.grantReadWriteData(bffService.taskDefinition.taskRole);
    props.auditTable.grantReadWriteData(bffService.taskDefinition.taskRole);
    bffService.taskDefinition.taskRole.addToPrincipalPolicy(bedrockPolicy);
    bffService.taskDefinition.taskRole.addToPrincipalPolicy(pollyPolicy);

    // --- AI Worker Service ---
    const workerTaskDef = new ecs.FargateTaskDefinition(this, "WorkerTaskDef", {
      cpu: 512,
      memoryLimitMiB: 1024,
    });

    workerTaskDef.addContainer("worker", {
      image: ecs.ContainerImage.fromAsset(".", {
        file: "services/ai-worker/Dockerfile",
      }),
      environment: {
        WORKER_MODE: "sqs",
        AWS_REGION: cdk.Stack.of(this).region,
        S3_BUCKET: props.bucket.bucketName,
        DYNAMODB_TABLE: props.documentsTable.tableName,
        NOVA_LITE_MODEL_ID: "amazon.nova-2-lite-v1:0",
        SQS_QUEUE_URL: props.processingQueue.queueUrl,
      },
      logging: ecs.LogDrivers.awsLogs({
        logGroup: new logs.LogGroup(this, "WorkerLogs", {
          logGroupName: "/docbrief/ai-worker",
          retention: logs.RetentionDays.ONE_WEEK,
          removalPolicy: cdk.RemovalPolicy.DESTROY,
        }),
        streamPrefix: "worker",
      }),
    });

    props.bucket.grantReadWrite(workerTaskDef.taskRole);
    props.documentsTable.grantReadWriteData(workerTaskDef.taskRole);
    props.processingQueue.grantConsumeMessages(workerTaskDef.taskRole);
    workerTaskDef.taskRole.addToPrincipalPolicy(bedrockPolicy);

    new ecs.FargateService(this, "WorkerService", {
      cluster,
      taskDefinition: workerTaskDef,
      desiredCount: 1,
    });
  }
}
