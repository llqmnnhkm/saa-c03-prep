// Original SAA-C03 style practice questions.
//
// Each question:
//   id        unique string
//   domain    1 Secure · 2 Resilient · 3 High-performing · 4 Cost-optimized
//   services  ids from data/services.js (become "Study more" links)
//   compare   optional comparison id from data/services.js
//   q         the scenario
//   options   answer choices (shuffled when shown)
//   answer    indexes of the correct option(s); more than one = "Choose N"
//   why       one explanation per option, same order as options
//   study     what to review next
// Inline formatting: `code` and **bold**.
//
// Extra questions live in one file per domain (questions-secure.js etc.).

import { SECURE } from './questions-secure.js';
import { RESILIENT } from './questions-resilient.js';
import { PERFORMANCE } from './questions-performance.js';
import { COST } from './questions-cost.js';
import { AI_DB } from './questions-ai-db.js';
import { ANALYTICS_MIGRATION } from './questions-analytics-migration.js';
import { AIF_QUESTIONS } from './questions-aif.js';

const SAA_DOMAINS = [
  { id: 1, name: 'Secure', full: 'Design Secure Architectures', weight: 30 },
  { id: 2, name: 'Resilient', full: 'Design Resilient Architectures', weight: 26 },
  { id: 3, name: 'High-performing', full: 'Design High-Performing Architectures', weight: 24 },
  { id: 4, name: 'Cost-optimized', full: 'Design Cost-Optimized Architectures', weight: 20 },
];

const CORE = [
  /* ------------------------------------------------ Domain 1 · Secure -- */
  {
    id: 'q001', domain: 1, services: ['iam', 'ec2', 's3'],
    q: 'An application on Amazon EC2 must read and write objects in a single S3 bucket. The security team does not allow long-term credentials to be stored on servers. What should a solutions architect do?',
    options: [
      'Create an IAM user, generate access keys and store them in the application’s config file.',
      'Create an IAM role with a policy that allows access to the bucket and attach it to the instance through an instance profile.',
      'Make the bucket public and restrict it with a bucket policy that allows only the instance’s public IP as the source.',
      'Store an IAM user’s access keys in AWS Secrets Manager, rotate them every 90 days, and fetch them at startup.',
    ],
    answer: [1],
    why: [
      'Access keys are long-term credentials, which is exactly what the security team banned. They can leak and must be rotated by hand.',
      'An instance profile gives the app **temporary credentials** from AWS STS that rotate automatically. Scope the policy to the one bucket for least privilege.',
      'A public bucket exposes the data, and public IPs change. Never grant application access this way.',
      'Better than a config file, but it still depends on long-term IAM user keys. A role removes the keys entirely.',
    ],
    study: 'IAM roles for EC2, instance profiles and how STS issues temporary credentials. Practise writing a least-privilege policy scoped to one bucket ARN.',
  },
  {
    id: 'q002', domain: 1, services: ['vpcendpoints', 'vpc', 'sqs'],
    q: 'EC2 instances in a private subnet with no internet access must send messages to Amazon SQS. The traffic must not traverse the public internet. What is the most secure solution?',
    options: [
      'Add a NAT gateway in a public subnet and route the private subnet’s internet traffic through it.',
      'Create an interface VPC endpoint for SQS in the private subnets and enable private DNS.',
      'Create a gateway VPC endpoint for SQS and add it to the private subnet’s route table.',
      'Attach an internet gateway and give the instances public IPs restricted by security groups.',
    ],
    answer: [1],
    why: [
      'It works, but traffic goes out to the public SQS endpoint and the instances gain outbound internet access they don’t need.',
      'An interface endpoint (AWS PrivateLink) puts an ENI for SQS inside your subnet, so traffic stays on the AWS network. Private DNS means the SDK needs no code changes.',
      'Gateway endpoints only exist for **S3 and DynamoDB**. SQS uses an interface endpoint.',
      'This makes the instances internet-facing, which breaks the requirement.',
    ],
    study: 'Gateway vs interface VPC endpoints. Gateway endpoints exist only for S3 and DynamoDB and are free. Every other service uses an interface endpoint (PrivateLink), billed per hour and per GB.',
  },
  {
    id: 'q003', domain: 1, services: ['cloudfront', 's3'],
    q: 'A static website is stored in an S3 bucket and served through Amazon CloudFront. Users must not be able to bypass CloudFront and read objects from the bucket directly. What should the architect do?',
    options: [
      'Enable S3 static website hosting, make the bucket public and point the distribution at the website endpoint.',
      'Use origin access control (OAC), allow only that distribution in the bucket policy, and keep Block Public Access on.',
      'Generate S3 presigned URLs for every object on the site and have CloudFront forward them to the bucket.',
      'Enable S3 Transfer Acceleration on the bucket and route CloudFront through the accelerate endpoint.',
    ],
    answer: [1],
    why: [
      'A public bucket is exactly what lets users bypass CloudFront.',
      'With OAC, CloudFront signs its requests to S3. The bucket policy allows the `cloudfront.amazonaws.com` principal only when `AWS:SourceArn` matches your distribution, and the bucket stays private.',
      'Presigned URLs give temporary access to individual objects. They’re heavy to manage for a whole site and don’t stop direct access.',
      'Transfer Acceleration speeds up transfers to S3. It does nothing for access control.',
    ],
    study: 'CloudFront origin access control (the successor to OAI), bucket policies with the `AWS:SourceArn` condition, and S3 Block Public Access.',
  },
  {
    id: 'q004', domain: 1, services: ['organizations', 'iam'],
    q: 'A company uses AWS Organizations with dozens of accounts. Compliance requires that nobody in member accounts, including account administrators, can create resources outside us-east-1 and eu-west-1. Which solution is most effective?',
    options: [
      'Attach an IAM policy that denies other Regions to every user and role in each account, and review it monthly.',
      'Attach an SCP to the organization root that denies actions when `aws:RequestedRegion` is not one of the two Regions.',
      'Use AWS Config rules to detect resources created in other Regions.',
      'Enable AWS CloudTrail in all Regions and alert the security team on any API call made outside the two Regions.',
    ],
    answer: [1],
    why: [
      'Account admins can simply detach or edit IAM policies, and it doesn’t scale across dozens of accounts.',
      'SCPs set the **maximum** permissions for every principal in the member accounts, including admins. A Region deny is a classic SCP. Exempt global services such as IAM, Organizations and CloudFront.',
      'AWS Config is detective. It tells you after the fact and doesn’t prevent anything.',
      'Also detective only. It alerts on calls but doesn’t block them.',
    ],
    study: 'Service control policies: they never grant permissions, they restrict member accounts (not the management account), and they work with condition keys like `aws:RequestedRegion`.',
  },
  {
    id: 'q005', domain: 1, services: ['secretsmanager', 'rds'],
    q: 'An application connects to Amazon RDS for MySQL with credentials hard-coded in its source code. Security wants the credentials removed from code and rotated automatically every 30 days, with the least operational effort. What should the architect recommend?',
    options: [
      'Store them in AWS Secrets Manager with automatic rotation turned on, and have the app read the secret at runtime.',
      'Store the credentials as a SecureString in Systems Manager Parameter Store and write a cron job on the server to rotate them.',
      'Encrypt the credentials with AWS KMS, keep the ciphertext in the source code and decrypt it when the app starts.',
      'Put the credentials in an encrypted S3 object, restrict it with a bucket policy, and rotate them manually each month.',
    ],
    answer: [0],
    why: [
      'Secrets Manager has managed rotation for RDS, so it changes the database password and the secret together on a schedule. The app just calls `GetSecretValue`.',
      'Parameter Store has no built-in rotation, so you’d have to build and run it yourself.',
      'The secret is still in the code and nothing rotates it.',
      'Manual rotation is the opposite of “least operational effort”.',
    ],
    study: 'Secrets Manager vs Parameter Store. Secrets Manager has built-in rotation and cross-Region replication but costs per secret. Parameter Store’s standard tier is free with no rotation. RDS can also manage the master password in Secrets Manager for you.',
  },
  {
    id: 'q006', domain: 1, services: ['waf', 'elb'],
    q: 'A public web application behind an Application Load Balancer is receiving SQL injection and cross-site scripting attempts. The company wants to block these requests without changing application code. What should the architect do?',
    options: [
      'Add security group rules on the ALB that block requests containing SQL keywords or script tags.',
      'Add deny rules to the subnet’s network ACL.',
      'Associate an AWS WAF web ACL with the ALB using the managed SQL injection and XSS rule groups.',
      'Rely on AWS Shield Standard, which inspects HTTP payloads for injection attacks at no extra cost.',
    ],
    answer: [2],
    why: [
      'Security groups filter by IP, port and protocol only. They can’t look inside an HTTP request.',
      'Network ACLs work at layers 3 and 4 too, so they can’t see SQL in a query string.',
      'AWS WAF inspects layer 7 requests (headers, body, URI) and the AWS managed rule groups cover SQLi and XSS out of the box.',
      'Shield Standard protects against network-layer DDoS. It doesn’t inspect application payloads.',
    ],
    study: 'AWS WAF attaches to CloudFront, ALB, API Gateway, AppSync and Cognito, but not to NLB. Know managed rule groups, rate-based rules, IP sets and geo match.',
  },
  {
    id: 'q007', domain: 1, services: ['guardduty'],
    q: 'A security team wants to be alerted if any EC2 instance communicates with known malicious IP addresses or starts cryptocurrency mining. They want minimal setup and no agents to install. Which service should they use?',
    options: [
      'Amazon Inspector',
      'Amazon GuardDuty',
      'Amazon Macie',
      'AWS Config',
    ],
    answer: [1],
    why: [
      'Inspector scans for software vulnerabilities and unintended network exposure. It doesn’t detect active threats in traffic.',
      'GuardDuty analyses VPC Flow Logs, DNS logs and CloudTrail events with threat intelligence. It flags crypto-mining and malicious IP traffic with one click to enable, and needs no agents.',
      'Macie finds sensitive data such as PII in S3. It doesn’t monitor EC2 traffic.',
      'Config tracks resource configuration and compliance, not network threats.',
    ],
    study: 'GuardDuty data sources and protection plans (S3, EKS, RDS, Lambda, malware protection). Send findings to EventBridge for automated response.',
  },
  {
    id: 'q008', domain: 1, services: ['macie', 's3'],
    q: 'A company must find out which of its hundreds of S3 buckets contain personally identifiable information such as passport and credit card numbers, and keep reporting on it continuously. Which service meets this with the least effort?',
    options: [
      'Amazon Macie',
      'Amazon GuardDuty S3 Protection',
      'Amazon Athena queries against each bucket',
      'S3 Inventory reports',
    ],
    answer: [0],
    why: [
      'Macie uses managed data identifiers and machine learning to discover and classify sensitive data across your S3 estate, and reports findings automatically.',
      'GuardDuty S3 Protection looks for suspicious access patterns. It doesn’t classify what’s inside objects.',
      'You’d have to define schemas and write queries for every data format. That’s a lot of manual work and easy to get wrong.',
      'S3 Inventory lists objects and their metadata, not their contents.',
    ],
    study: 'Know the security services by job: Macie for sensitive data in S3, GuardDuty for threats, Inspector for vulnerabilities, Config for configuration compliance, and Security Hub to aggregate findings.',
  },
  {
    id: 'q009', domain: 1, services: ['cognito', 's3', 'iam'],
    q: 'A mobile app lets users sign in with email or with Google, then upload photos directly into their own folder in an S3 bucket. No AWS credentials may be embedded in the app. What should the architect use?',
    options: [
      'Create an IAM user for every app user when they sign up, and give each one access keys limited to their own prefix.',
      'Use a Cognito user pool (with Google federation) for sign-in, and a Cognito identity pool for temporary credentials scoped to the user’s prefix.',
      'Embed one IAM user’s access keys in the app, and restrict them with a bucket policy that allows writes only under each user’s prefix.',
      'Issue each user an API Gateway API key, and have a Lambda function check the key and write the files to the user’s folder.',
    ],
    answer: [1],
    why: [
      'IAM users are for people and workloads in your company, not millions of app users. You’d also hit IAM quotas.',
      'User pools handle authentication and social sign-in. Identity pools exchange the token for temporary STS credentials. A policy variable such as `${cognito-identity.amazonaws.com:sub}` keeps each user in their own folder.',
      'Anyone can extract embedded keys from an app.',
      'API keys are for usage plans and throttling. They don’t prove who a user is.',
    ],
    study: 'Cognito user pools (sign-up, sign-in, JWTs, federation) vs identity pools (temporary AWS credentials). Also IAM policy variables for per-user access.',
  },
  {
    id: 'q010', domain: 1, services: ['rds', 'kms'],
    q: 'An existing Amazon RDS for PostgreSQL DB instance was created without encryption. Compliance now requires encryption at rest. What should the architect do?',
    options: [
      'Modify the DB instance, turn on storage encryption with a KMS key, and apply the change during the next maintenance window.',
      'Snapshot the instance, copy the snapshot with encryption enabled, restore a new instance from the copy, and repoint the app.',
      'Create an encrypted read replica of the unencrypted instance, wait for it to catch up, then promote it.',
      'Encrypt the underlying EBS volumes from the EC2 console.',
    ],
    answer: [1],
    why: [
      'You can only choose RDS encryption when the instance is created. It can’t be switched on later.',
      'This is the supported path: snapshot → encrypted snapshot copy → restore. Plan a short cut-over, or use DMS to keep the two in sync during the move.',
      'You can’t create an encrypted read replica from an unencrypted instance.',
      'RDS manages its own storage. You can’t reach its volumes from the EC2 console.',
    ],
    study: 'RDS encryption rules. It’s set at creation, uses KMS, and covers snapshots, backups and replicas. To encrypt an existing database, copy an encrypted snapshot and restore it.',
  },
  {
    id: 'q011', domain: 1, services: ['ssm', 'ec2'],
    q: 'Administrators need shell access to Linux EC2 instances in private subnets. Security requires no open inbound ports, no bastion hosts, no SSH keys, and a log of every session. What should the architect implement?',
    options: [
      'A bastion host in a public subnet that allows SSH only from corporate IP addresses, with keys stored in Secrets Manager.',
      'Systems Manager Session Manager, with the SSM Agent, an instance role and session logging to S3 or CloudWatch Logs.',
      'EC2 Instance Connect with port 22 open to 0.0.0.0/0.',
      'A Site-to-Site VPN from the office, then SSH to the instances’ private IPs using keys kept in a vault.',
    ],
    answer: [1],
    why: [
      'A bastion is exactly what the requirement rules out, and it still uses SSH keys and an open port.',
      'Session Manager connects through the SSM Agent with outbound HTTPS only, so no inbound ports or keys are needed. IAM controls who can connect and every session can be logged. Private subnets need a NAT gateway or VPC endpoints for SSM.',
      'This opens SSH to the world.',
      'It still needs port 22 open and SSH keys.',
    ],
    study: 'Session Manager: no inbound ports, IAM-based access, session logging. Private instances need the `ssm`, `ssmmessages` and `ec2messages` interface endpoints, or a NAT gateway.',
  },
  {
    id: 'q012', domain: 1, services: ['cloudtrail'],
    q: 'An S3 bucket was deleted last week. The security team must find out which IAM principal deleted it and from which IP address. Where should they look?',
    options: [
      'Amazon CloudWatch metrics for S3, looking at the bucket’s request metrics',
      'AWS CloudTrail event history, filtered on the `DeleteBucket` event',
      'VPC Flow Logs for the S3 gateway endpoint',
      'AWS Config resource timeline for the deleted bucket',
    ],
    answer: [1],
    why: [
      'Metrics show things like request counts and bucket size, not who made a call.',
      'CloudTrail records every management API call with the identity, time, source IP and parameters. Event history keeps 90 days for free.',
      'Flow logs capture IP traffic metadata (source, destination, ports). They don’t record API identities.',
      'Config shows that the bucket changed and can link to the related CloudTrail event, but the identity and IP come from CloudTrail.',
    ],
    study: 'CloudTrail management events vs data events, which are off by default (for example S3 object-level calls). Create a trail to S3 for retention beyond 90 days, and use an organization trail for all accounts.',
  },
  {
    id: 'q013', domain: 1, services: ['vpc'], compare: 'sgnacl',
    q: 'A web application in a public subnet is being probed by a specific malicious IP range. The team must block that range from reaching any instance in the subnet immediately. What should they do?',
    options: [
      'Add a deny rule for the range to the instances’ security group, above the existing allow rules.',
      'Add an inbound deny rule for the range to the subnet’s network ACL, numbered before the allow rules.',
      'Detach the internet gateway from the VPC.',
      'Remove the public IP addresses from the instances so they can’t be reached directly.',
    ],
    answer: [1],
    why: [
      'Security groups only support **allow** rules, so you can’t deny a range with them.',
      'Network ACLs support allow and deny rules and are evaluated in rule-number order. A low-numbered deny wins before the allow rules, for the whole subnet.',
      'This takes the whole application offline for everyone.',
      'This also breaks the site for legitimate users.',
    ],
    study: 'Security groups are stateful, allow-only and attached to ENIs. NACLs are stateless, allow and deny, ordered and work at the subnet level. With a WAF in front, an IP set rule is another option.',
  },
  {
    id: 'q014', domain: 1, services: ['kms', 's3'],
    q: 'A company must encrypt S3 data at rest with keys it controls. It needs an audit trail of every use of the key and must be able to disable the key immediately if it is compromised. Which option meets these requirements?',
    options: [
      'Server-side encryption with S3 managed keys (SSE-S3)',
      'Server-side encryption with a customer managed AWS KMS key (SSE-KMS)',
      'Server-side encryption with customer-provided keys (SSE-C)',
      'Client-side encryption with a key stored on an administrator’s laptop',
    ],
    answer: [1],
    why: [
      'SSE-S3 is managed entirely by AWS. You can’t audit each key use or disable the key.',
      'A customer managed KMS key gives you a key policy you control, CloudTrail logs for every `Decrypt` and `GenerateDataKey` call, and the ability to disable or rotate the key.',
      'With SSE-C you send the key with every request and AWS doesn’t store it. There’s no KMS audit trail and the operational burden is high.',
      'One laptop is a single point of failure and has no audit trail.',
    ],
    study: 'S3 encryption options: SSE-S3 (the default), SSE-KMS, DSSE-KMS and SSE-C. S3 Bucket Keys reduce KMS request costs, and you can enforce encryption with bucket policies.',
  },
  {
    id: 'q015', domain: 1, services: ['iam', 'dynamodb', 'lambda'],
    q: 'A Lambda function in Account B must read items from a DynamoDB table in Account A. What is the most secure way to grant access?',
    options: [
      'Create an IAM user in Account A with read access, and put its access keys in the function’s encrypted environment variables.',
      'Create a role in Account A with read access to the table, whose trust policy lets the function’s execution role in Account B assume it.',
      'Add a resource-based policy to the table that allows `"Principal": "*"`.',
      'Copy the table to Account B every night with an AWS Glue job and read the copy.',
    ],
    answer: [1],
    why: [
      'Long-term keys in environment variables can leak and must be rotated by hand.',
      'Cross-account roles are the standard pattern. The function calls `sts:AssumeRole` and gets short-lived credentials. The trust policy controls who can assume the role, and the permissions policy controls what they can do.',
      'A wildcard principal opens the table to any AWS account.',
      'The data goes stale and you pay for a second copy.',
    ],
    study: 'Cross-account access: trust policy vs permissions policy, and how STS AssumeRole works. Some services also support resource-based policies scoped to specific account IDs.',
  },
  {
    id: 'q016', domain: 1, services: ['s3'],
    q: 'Financial records in S3 must be kept for 7 years in a write-once-read-many (WORM) state. Nobody, including the root user, may delete or overwrite them during that time. What should the architect configure?',
    options: [
      'S3 Versioning with MFA Delete',
      'S3 Object Lock in compliance mode with a 7-year retention period',
      'S3 Object Lock in governance mode with a 7-year retention period',
      'A bucket policy that denies `s3:DeleteObject` for everyone',
    ],
    answer: [1],
    why: [
      'MFA Delete adds friction, but the root user with MFA can still delete versions.',
      'In compliance mode, no user, including root, can delete or overwrite a locked version or shorten its retention until it expires.',
      'In governance mode, users with `s3:BypassGovernanceRetention` can still delete objects, so it isn’t true WORM.',
      'An admin or root can edit or remove a bucket policy.',
    ],
    study: 'S3 Object Lock: compliance vs governance mode, retention periods vs legal holds. Object Lock requires versioning. S3 Glacier Vault Lock is the equivalent control for Glacier vaults.',
  },
  {
    id: 'q017', domain: 1, services: ['iam'],
    q: 'Which TWO actions follow AWS best practices for protecting the AWS account root user? (Choose two.)',
    options: [
      'Enable multi-factor authentication (MFA) on the root user.',
      'Create access keys for the root user and store them in Secrets Manager.',
      'Use the root user only for the few tasks that require it, and use IAM Identity Center or IAM roles for daily work.',
      'Share the root password with the operations team so someone can always sign in.',
      'Turn off the root user’s console password and use its access keys instead.',
    ],
    answer: [0, 2],
    why: [
      'MFA on root is the single most important protection for the account.',
      'Root access keys should not exist. If any do, delete them.',
      'Root is for root-only tasks such as changing the support plan or closing the account. Everyday work uses federated or role-based access.',
      'A shared password can’t be audited back to a person and widens the attack surface.',
      'This is backwards. Access keys for root are the bigger risk.',
    ],
    study: 'Root user best practices, IAM Identity Center for workforce access, and centrally managing root access for member accounts in AWS Organizations.',
  },
  {
    id: 'q018', domain: 1, services: ['shield', 'cloudfront', 'route53'],
    q: 'A business-critical public application on CloudFront and Route 53 has been targeted by large DDoS attacks. The company wants 24/7 access to AWS DDoS experts and protection from the extra scaling charges an attack causes. What should the architect recommend?',
    options: [
      'AWS Shield Standard',
      'AWS Shield Advanced',
      'AWS WAF rate-based rules only',
      'Amazon GuardDuty',
    ],
    answer: [1],
    why: [
      'Shield Standard is free and automatic for layer 3/4 attacks, but it doesn’t include the response team or cost protection.',
      'Shield Advanced adds the Shield Response Team (SRT), DDoS cost protection, advanced detection and visibility, and WAF at no extra cost for protected resources.',
      'Rate-based rules help against HTTP floods but give you no experts and no cost protection.',
      'GuardDuty detects threats in your account. It doesn’t mitigate DDoS.',
    ],
    study: 'Shield Standard vs Advanced: which resources Advanced protects (CloudFront, Route 53, Global Accelerator, ELB, Elastic IP), the SRT and cost protection.',
  },
  {
    id: 'q019', domain: 1, services: ['s3', 'organizations'],
    q: 'A bucket in a shared-services account must be readable by any IAM principal in the company’s AWS Organization, including accounts added later, but by nobody outside it. Which solution requires the least ongoing administration?',
    options: [
      'List every account ID in the bucket policy as a principal, and update the policy whenever a new account joins the organization.',
      'Use a bucket policy allowing `s3:GetObject` to any principal, with the condition `aws:PrincipalOrgID` equal to the organization ID.',
      'Turn off Block Public Access and make the objects public.',
      'Create an IAM user in the shared-services account for each other account.',
    ],
    answer: [1],
    why: [
      'It works, but someone has to update the policy every time the organization changes.',
      '`aws:PrincipalOrgID` restricts access to principals in your organization, so new accounts are covered automatically.',
      'Public objects can be read by anyone on the internet.',
      'IAM users with keys are long-term credentials and painful to manage.',
    ],
    study: 'Global condition keys for resource policies: `aws:PrincipalOrgID`, `aws:PrincipalOrgPaths`, `aws:SourceVpce`, `aws:SourceIp` and `aws:SecureTransport`.',
  },
  {
    id: 'q020', domain: 1, services: ['vpc', 'rds', 'ec2'], compare: 'sgnacl',
    q: 'A three-tier application has a web tier in public subnets and an app tier and Amazon RDS for MySQL in private subnets. App servers scale in and out often. How should the database security group be configured?',
    options: [
      'Allow inbound TCP 3306 from 0.0.0.0/0, because the database is in a private subnet.',
      'Allow inbound TCP 3306 with the app tier’s security group as the source.',
      'Allow inbound TCP 3306 from the private IPs of the current app servers and update the rule when they scale.',
      'Allow all inbound traffic from the VPC CIDR range.',
    ],
    answer: [1],
    why: [
      'A private subnet isn’t a security control on its own. Anything that reaches the VPC could connect.',
      'Using a security group as the source means any instance in the app tier SG is allowed, however many there are, and nothing else is.',
      'IP-based rules break every time Auto Scaling replaces an instance.',
      'Far too broad. The web tier and everything else in the VPC could reach the database.',
    ],
    study: 'Security group chaining (ALB SG → app SG → DB SG), with each tier allowing only its own port from the tier in front of it.',
  },
  {
    id: 'q021', domain: 1, services: ['config', 'ebs', 'ssm'],
    q: 'The security team wants to continuously check whether any EBS volume in the account is unencrypted and automatically remediate any non-compliant volume. What should the architect use?',
    options: [
      'AWS Config with the `encrypted-volumes` managed rule and automatic remediation through Systems Manager Automation.',
      'AWS Trusted Advisor weekly reports, with an on-call engineer encrypting each flagged volume by hand the next day.',
      'AWS CloudTrail Insights alerts on unusual `CreateVolume` activity.',
      'Amazon Inspector EC2 scanning, with findings sent to EventBridge to trigger a fix.',
    ],
    answer: [0],
    why: [
      'Config evaluates resources against rules continuously and can trigger SSM Automation to fix them. Turning on **EBS encryption by default** also stops new unencrypted volumes.',
      'Trusted Advisor gives recommendations but has no automatic remediation for this.',
      'CloudTrail Insights flags unusual API activity, not resource configuration.',
      'Inspector finds software vulnerabilities, not storage encryption settings.',
    ],
    study: 'AWS Config: configuration history, managed vs custom rules, conformance packs, and remediation with SSM Automation.',
  },

  /* --------------------------------------------- Domain 2 · Resilient -- */
  {
    id: 'q022', domain: 2, services: ['sqs', 'autoscaling'], compare: 'messaging',
    q: 'An order website sends orders directly to backend processing servers. During flash sales the backend is overwhelmed and some orders are lost. The company must not lose orders and must absorb spikes. What should the architect do?',
    options: [
      'Move the backend to a larger instance type and raise its connection limits for flash sales.',
      'Put an Amazon SQS queue between the web tier and the processors, and scale the processors on the queue backlog.',
      'Publish orders to an Amazon SNS topic that pushes each order to the processors over HTTPS as it arrives.',
      'Deploy the backend in a second Availability Zone.',
    ],
    answer: [1],
    why: [
      'A bigger box raises the ceiling but the next bigger spike still drops orders.',
      'The queue stores orders durably until a processor is ready. Producers and consumers scale independently, and scaling on backlog per instance adds workers when the queue grows.',
      'SNS pushes to subscribers. It doesn’t hold a backlog for consumers that are overwhelmed.',
      'More AZs improve availability, not the ability to absorb load spikes.',
    ],
    study: 'Decoupling with SQS: retention (1 minute to 14 days, default 4 days), visibility timeout, dead-letter queues, and scaling consumers on the `ApproximateNumberOfMessagesVisible` backlog.',
  },
  {
    id: 'q023', domain: 2, services: ['rds'],
    q: 'A production Amazon RDS for MySQL database runs in a single Availability Zone. The business needs automatic failover with no data loss if that AZ fails, with minimal application changes. What should the architect do?',
    options: [
      'Create a read replica in another AZ and promote it manually during an outage.',
      'Convert the instance to a Multi-AZ deployment.',
      'Take hourly snapshots and copy them to another AZ.',
      'Migrate the database to Amazon DynamoDB.',
    ],
    answer: [1],
    why: [
      'Read replicas replicate asynchronously, so you can lose recent writes, and promotion is manual.',
      'Multi-AZ keeps a synchronous standby in another AZ and fails over automatically. The DNS endpoint stays the same, so the app needs no changes.',
      'Restoring from a snapshot is slow and loses everything since the last snapshot.',
      'A full re-platform is far from “minimal application changes”.',
    ],
    study: 'RDS Multi-AZ DB instance (one standby that doesn’t serve reads) vs Multi-AZ DB cluster (two readable standbys) vs read replicas (asynchronous, for read scaling).',
  },
  {
    id: 'q024', domain: 2, services: ['elb', 'autoscaling', 'ec2'],
    q: 'A stateless web application runs on a single EC2 instance. It must become highly available and handle changing traffic levels. What should the architect do?',
    options: [
      'Move to a larger instance with an Elastic IP, and take EBS snapshots every hour so it can be rebuilt quickly.',
      'Run instances in an Auto Scaling group across two or more AZs behind an Application Load Balancer, with ELB health checks.',
      'Run two instances in the same AZ behind a Network Load Balancer, with cross-zone load balancing turned on.',
      'Attach an Elastic IP and use Route 53 simple routing to the instance.',
    ],
    answer: [1],
    why: [
      'Still a single instance. Snapshots help recovery but not availability.',
      'This is the standard pattern. The ALB spreads traffic across AZs, ELB health checks replace bad instances, and scaling policies follow demand.',
      'One AZ is a single point of failure.',
      'Still one instance, and DNS gives you no failover or scaling.',
    ],
    study: 'ALB + Auto Scaling across multiple AZs. Use ELB health checks on the group and keep instances stateless, with sessions in ElastiCache or DynamoDB.',
  },
  {
    id: 'q025', domain: 2, services: ['aurora'],
    q: 'A global application uses Amazon Aurora MySQL in us-east-1. It needs disaster recovery in another Region with an RPO of about 1 second and an RTO of about 1 minute, and low-latency reads for users in Europe. Which solution fits best?',
    options: [
      'Aurora Global Database with a secondary cluster in eu-west-1.',
      'Daily cross-Region snapshot copies to eu-west-1.',
      'Additional Aurora Replicas in other AZs in us-east-1.',
      'AWS DMS continuous replication to an RDS for MySQL instance in eu-west-1.',
    ],
    answer: [0],
    why: [
      'Global Database replicates at the storage layer with typical lag under a second. The secondary serves local reads and can be promoted in about a minute.',
      'Restoring a daily snapshot means an RPO of up to 24 hours and a long RTO.',
      'These stay in the same Region, so they don’t survive a Regional outage.',
      'More moving parts, more lag and a slower, manual failover.',
    ],
    study: 'Aurora Global Database (storage-based replication, managed switchover and failover) vs cross-Region read replicas vs snapshot copies.',
  },
  {
    id: 'q026', domain: 2, services: ['rds', 'route53', 'backup'], compare: 'dr',
    q: 'A company needs disaster recovery in a second Region with an RTO of 30 minutes and an RPO of a few minutes, at low cost. The plan is to keep a continuously replicated copy of the database running in the DR Region, and only launch application servers when a disaster happens. Which DR strategy is this?',
    options: [
      'Backup and restore',
      'Pilot light',
      'Warm standby',
      'Multi-site active/active',
    ],
    answer: [1],
    why: [
      'Backup and restore keeps nothing running. Recovery takes hours.',
      'In pilot light the core (the replicated database) is always on, while compute is off or minimal and scaled up on failover.',
      'Warm standby runs a scaled-down but fully working copy of the whole stack all the time.',
      'Multi-site runs full production capacity in both Regions, which is the most expensive option.',
    ],
    study: 'The four DR strategies in order of cost and speed: backup & restore (hours), pilot light (tens of minutes), warm standby (minutes), multi-site active/active (near zero).',
  },
  {
    id: 'q027', domain: 2, services: ['route53', 's3', 'elb'], compare: 'route53',
    q: 'A website runs behind an Application Load Balancer in one Region. If the site becomes unhealthy, users must automatically be shown a static maintenance page hosted in Amazon S3. What should the architect configure?',
    options: [
      'Route 53 failover routing: primary record for the ALB with a health check, secondary record for an S3 static website.',
      'Route 53 weighted routing, with 50% of users sent to the ALB and 50% to the S3 maintenance page.',
      'Route 53 latency-based routing between the ALB and the S3 static website, with health checks.',
      'CloudFront geo restriction that blocks users while the site is down.',
    ],
    answer: [0],
    why: [
      'Failover routing answers with the primary while its health check passes and switches to the secondary when it fails. This is active-passive.',
      'Half of users would see the maintenance page all the time.',
      'Latency routing picks by latency, so some users would get the maintenance page even while the site is healthy.',
      'Geo restriction allows or blocks countries. It isn’t about health.',
    ],
    study: 'Route 53 routing policies and health checks. Alias records can point at ALBs, CloudFront and S3 website endpoints, including at the zone apex.',
  },
  {
    id: 'q028', domain: 2, services: ['sns', 'sqs'], compare: 'messaging',
    q: 'When an order is placed, three independent systems (billing, shipping and analytics) must each receive the event and process it at their own pace. If one system is down, the others must not be affected and no events may be lost. What should the architect design?',
    options: [
      'One SQS queue that all three systems poll.',
      'An SNS topic with three SQS queues subscribed, one per system (fan-out).',
      'An SNS topic with email subscriptions for each team.',
      'Amazon Data Firehose to S3, with each system processing files nightly.',
    ],
    answer: [1],
    why: [
      'Each SQS message goes to one consumer, so the three systems would steal messages from each other.',
      'SNS copies each event to every subscribed queue. Each queue buffers its own copy if its consumer is down. Add message filtering if a system only needs some events.',
      'Email is for humans, not for system-to-system processing.',
      'Not event-driven, and nightly batches add a day of delay.',
    ],
    study: 'The SNS → SQS fan-out pattern, SNS message filtering, and EventBridge as an alternative for content-based routing.',
  },
  {
    id: 'q029', domain: 2, services: ['efs'], compare: 'storage',
    q: 'A content management system runs on Linux EC2 instances in an Auto Scaling group across three Availability Zones. All instances need read/write access to the same set of files, and the storage should grow automatically. Which storage should the architect choose?',
    options: [
      'One EBS volume shared by all instances with Multi-Attach.',
      'Amazon EFS mounted on every instance.',
      'Instance store volumes kept in sync with rsync.',
      'An S3 bucket where the instances edit files in place.',
    ],
    answer: [1],
    why: [
      'Multi-Attach works only for io1/io2 within one AZ and needs a cluster-aware file system.',
      'EFS is a managed NFS file system that thousands of Linux clients in multiple AZs can mount at once. It grows and shrinks automatically.',
      'Instance store is ephemeral and the sync is fragile.',
      'S3 is object storage. You can’t edit part of a file in place or lock files the way a file system does.',
    ],
    study: 'Block vs file vs object storage. EFS for shared Linux files, FSx for Windows and SMB, EBS for one instance in one AZ.',
  },
  {
    id: 'q030', domain: 2, services: ['vpc'],
    q: 'Private subnets in three Availability Zones send outbound internet traffic through a single NAT gateway in AZ-a. What should change so outbound access survives the failure of any one AZ?',
    options: [
      'Replace the NAT gateway with a larger one, which AWS replicates across AZs automatically.',
      'Add a NAT gateway in a public subnet in each AZ, and route each private subnet to the one in its own AZ.',
      'Add a second internet gateway to the VPC.',
      'Run a NAT instance in each AZ, with a custom script that moves routes to a healthy instance on failure.',
    ],
    answer: [1],
    why: [
      'NAT gateways scale automatically and are **not** replicated across AZs. Size isn’t the problem, the single AZ is.',
      'A zonal NAT gateway is redundant only inside its AZ. One per AZ with per-AZ route tables removes the dependency and also avoids cross-AZ data charges.',
      'A VPC has only one internet gateway, and the IGW is already highly available.',
      'NAT instances are legacy, need patching and need scripts for failover.',
    ],
    study: 'NAT gateway design: one per AZ, per-AZ private route tables, data processing costs, and gateway endpoints to keep S3 and DynamoDB traffic off the NAT.',
  },
  {
    id: 'q031', domain: 2, services: ['sqs'], compare: 'messaging',
    q: 'A banking system sends transactions to a queue. Transactions for the same account must be processed in the order they were sent and never processed twice. Throughput is about 200 messages per second. Which solution should the architect use?',
    options: [
      'An SQS standard queue with a long visibility timeout',
      'An SQS FIFO queue with the account ID as message group ID',
      'An SNS standard topic with an SQS subscriber per account',
      'Kinesis Data Streams with a random partition key',
    ],
    answer: [1],
    why: [
      'Standard queues deliver at least once with best-effort ordering, so you can get duplicates and reordering.',
      'FIFO queues keep strict order within a message group and deduplicate messages (5-minute window). Using the account ID as the group keeps per-account ordering while different accounts process in parallel. 200 msg/s is well within FIFO limits.',
      'Standard topics don’t guarantee order and can deliver more than once.',
      'A random partition key scatters one account’s records across shards and breaks ordering. Consumers would also have to deduplicate.',
    ],
    study: 'SQS FIFO: message group IDs, deduplication IDs, throughput (300 API calls/s, 3,000 msg/s with batching, more with high-throughput mode). Standard: unlimited throughput, at-least-once delivery.',
  },
  {
    id: 'q032', domain: 2, services: ['stepfunctions', 'lambda'],
    q: 'An order workflow must validate payment, then reserve inventory and notify the warehouse in parallel, wait up to 3 days for a manager’s approval, and retry failed steps with backoff. The team wants as little orchestration code as possible. What should the architect use?',
    options: [
      'Lambda functions that call each other directly, storing approval state in DynamoDB between calls.',
      'A Step Functions Standard workflow with a Parallel state, Retry/Catch, and a task token for the approval.',
      'A Step Functions Express workflow with a Parallel state and a Wait state for the approval.',
      'SQS queues between each step, with cron jobs on EC2 to move work from one queue to the next.',
    ],
    answer: [1],
    why: [
      'Brittle chains with no central view, and a Lambda function can’t wait 3 days (its maximum is 15 minutes).',
      'Standard workflows can run for up to a year, retries and error handling are declarative, Parallel runs branches together, and the callback pattern pauses until someone approves.',
      'Express workflows run for at most 5 minutes, so they can’t wait for a human.',
      'Lots of custom glue code to build and maintain.',
    ],
    study: 'Step Functions Standard (long-running, exactly-once, auditable) vs Express (high-volume, up to 5 minutes). Also the Wait, Choice, Parallel and Map states, and the task token callback.',
  },
  {
    id: 'q033', domain: 2, services: ['sqs', 'lambda'],
    q: 'A Lambda function processes messages from an SQS queue. A few malformed messages fail every time, keep coming back and waste invocations. What should the architect do?',
    options: [
      'Raise the Lambda timeout to 15 minutes so the function has time to process the malformed messages.',
      'Configure a dead-letter queue on the source queue with a `maxReceiveCount`, so repeat failures are moved aside.',
      'Cut the queue’s message retention to 1 minute so failing messages expire before they are retried.',
      'Replace the queue with an SNS topic.',
    ],
    answer: [1],
    why: [
      'The messages fail because they’re malformed, not because the function is slow.',
      'After the set number of receives, SQS moves the message to the DLQ for inspection. Use DLQ redrive to replay messages once the bug is fixed. `ReportBatchItemFailures` stops one bad message from failing a whole batch.',
      'You’d silently lose good messages too.',
      'This loses the queue’s buffering without fixing anything.',
    ],
    study: 'SQS dead-letter queues and redrive, Lambda partial batch responses, and Lambda destinations for asynchronous invocations.',
  },
  {
    id: 'q034', domain: 2, services: ['dynamodb'],
    q: 'A gaming company has players on three continents. It needs a NoSQL database where players in each Region read and write locally with single-digit-millisecond latency, and the data must survive the loss of a whole Region. What should the architect choose?',
    options: [
      'DynamoDB global tables with replicas in the three Regions.',
      'A single DynamoDB table with DAX clusters in each Region.',
      'RDS for MySQL with cross-Region read replicas.',
      'A DynamoDB table with on-demand backups copied to other Regions.',
    ],
    answer: [0],
    why: [
      'Global tables are multi-Region and multi-active. Every Region accepts writes locally and replicates to the others, usually within a second.',
      'DAX is a cache that runs in the table’s own Region, so writes still go to one Region far from most players.',
      'Only the primary accepts writes, and it isn’t NoSQL.',
      'Restoring a backup takes time and loses recent data. It isn’t active-active.',
    ],
    study: 'DynamoDB global tables and their conflict handling, DAX, point-in-time recovery (35 days), Streams and TTL.',
  },
  {
    id: 'q035', domain: 2, services: ['directconnect', 'vpn'],
    q: 'A company connects to AWS with a single 10 Gbps AWS Direct Connect connection. Management wants a cost-effective backup path in case it fails, and reduced bandwidth during an outage is acceptable. What should the architect add?',
    options: [
      'A second Direct Connect connection at the same location, from the same provider.',
      'A Site-to-Site VPN as a backup, using BGP so traffic fails over automatically.',
      'A VPC peering connection to the on-premises network.',
      'AWS Global Accelerator in front of the VPC, with the data centre as an endpoint.',
    ],
    answer: [1],
    why: [
      'More expensive, and a single location is still a shared point of failure.',
      'A VPN over the internet is quick and cheap to set up. With BGP it takes over when Direct Connect routes disappear, at lower bandwidth.',
      'VPC peering only connects VPCs to each other, not to an on-premises network.',
      'Global Accelerator speeds up internet traffic to AWS endpoints. It isn’t hybrid connectivity.',
    ],
    study: 'Direct Connect resilience models (two connections at two locations for critical workloads), VPN as a backup, and the fact that Direct Connect traffic isn’t encrypted by default.',
  },
  {
    id: 'q036', domain: 2, services: ['autoscaling', 'rds', 'elb'],
    q: 'A three-tier application runs on EC2 instances in one Availability Zone with a single-AZ RDS database. Which TWO changes improve its resilience to an AZ failure? (Choose two.)',
    options: [
      'Configure the Auto Scaling group to launch instances across at least two AZs behind the load balancer.',
      'Enable Multi-AZ on the RDS database.',
      'Move the instances into a cluster placement group.',
      'Enable detailed CloudWatch monitoring on the instances.',
      'Increase the size of the EBS volumes.',
    ],
    answer: [0, 1],
    why: [
      'If one AZ fails, the instances in the others keep serving traffic and the group replaces the lost capacity.',
      'The database fails over automatically to its standby in another AZ.',
      'Cluster placement groups pack instances into a single AZ, which makes this worse.',
      'Better visibility, but it doesn’t keep the app running.',
      'Volume size has nothing to do with AZ failure.',
    ],
    study: 'Removing single points of failure tier by tier: load balancer, compute across AZs, database Multi-AZ, NAT per AZ.',
  },
  {
    id: 'q037', domain: 2, services: ['s3'],
    q: 'Users occasionally overwrite or delete important objects in an S3 bucket by mistake. The company must be able to recover any earlier version of an object. What should the architect enable?',
    options: [
      'S3 Versioning, with lifecycle expiry of old noncurrent versions',
      'S3 Transfer Acceleration with a daily copy to a second bucket',
      'S3 One Zone-IA storage class for all objects',
      'S3 server access logging to record who changed each object',
    ],
    answer: [0],
    why: [
      'Versioning keeps every version, and a delete only adds a delete marker you can remove. Lifecycle rules keep the cost of old versions in check.',
      'Speeds up uploads. No recovery.',
      'Less resilient, not more recoverable.',
      'Logs tell you who did it, but you can’t get the data back from a log.',
    ],
    study: 'S3 data protection: Versioning, MFA Delete, Object Lock, Cross-Region Replication (needs versioning) and AWS Backup for S3.',
  },
  {
    id: 'q038', domain: 2, services: ['backup'],
    q: 'A company runs workloads on EC2, EBS, RDS, DynamoDB and EFS. It wants one place to define backup schedules and retention, copy backups to another Region, and show compliance to auditors. What should the architect use?',
    options: [
      'AWS Backup with backup plans, cross-Region copy rules and AWS Backup Audit Manager.',
      'A Lambda function per service that calls each snapshot API on a schedule.',
      'Amazon Data Lifecycle Manager.',
      'S3 Cross-Region Replication.',
    ],
    answer: [0],
    why: [
      'AWS Backup centralises policies across these services, copies across Regions and accounts, and Audit Manager reports on compliance. Vault Lock adds WORM protection.',
      'Custom code to build, monitor and maintain for every service.',
      'Data Lifecycle Manager only covers EBS snapshots and EBS-backed AMIs.',
      'Only for S3 objects.',
    ],
    study: 'AWS Backup: plans, vaults, Vault Lock, cross-account and cross-Region copies, and organization-wide backup policies.',
  },

  /* -------------------------------------- Domain 3 · High-performing -- */
  {
    id: 'q039', domain: 3, services: ['cloudfront', 's3'],
    q: 'A media site in us-east-1 serves images and videos from S3 to users worldwide. Users in Asia and Europe report slow load times. How can performance be improved with minimal changes?',
    options: [
      'Put an Amazon CloudFront distribution in front of the S3 bucket.',
      'Replicate the bucket to every Region and build custom routing.',
      'Move the files to larger EC2 instances.',
      'Enable S3 Transfer Acceleration for downloads.',
    ],
    answer: [0],
    why: [
      'CloudFront caches content at edge locations close to users, cutting latency and load on the origin. It’s a configuration change, not a rebuild.',
      'Complex and expensive, and you’d still need to route users to the nearest copy.',
      'Instance size doesn’t fix distance.',
      'Transfer Acceleration mainly speeds up long-distance uploads to the bucket and doesn’t cache anything.',
    ],
    study: 'CloudFront: edge caching, cache behaviours and TTLs, origin access control, signed URLs and cookies, and when Global Accelerator fits better.',
  },
  {
    id: 'q040', domain: 3, services: ['rds'],
    q: 'An Amazon RDS for PostgreSQL database for an e-commerce site slows down because the analytics team runs heavy reporting queries during business hours. Write performance must not be affected. What should the architect do?',
    options: [
      'Create a read replica and point the reporting queries at the replica’s endpoint.',
      'Enable Multi-AZ and send the reporting queries to the standby instance’s endpoint.',
      'Increase the allocated storage.',
      'Put Amazon ElastiCache in front of the reporting queries.',
    ],
    answer: [0],
    why: [
      'A read replica offloads read-only work, so heavy reports run there and the primary keeps its capacity for writes.',
      'The standby in a Multi-AZ DB instance deployment can’t serve reads. It exists for failover.',
      'Storage size doesn’t stop queries competing for CPU and memory.',
      'Ad hoc analytical queries are rarely repeated, so a cache helps little.',
    ],
    study: 'RDS read replicas: asynchronous, up to 15 for MySQL, MariaDB and PostgreSQL, cross-Region capable, promotable. Don’t confuse them with Multi-AZ.',
  },
  {
    id: 'q041', domain: 3, services: ['dynamodb'],
    q: 'A retail application uses DynamoDB. During promotions the same few product items are read millions of times a minute, and the team needs microsecond read latency without changing the data model or much code. What should the architect add?',
    options: [
      'DynamoDB Accelerator (DAX)',
      'Switch the table to on-demand capacity.',
      'Add a global secondary index.',
      'Amazon ElastiCache with custom caching logic.',
    ],
    answer: [0],
    why: [
      'DAX is an in-memory, write-through cache built for DynamoDB. It uses the same API, so code changes are minimal, and reads drop to microseconds.',
      'On-demand changes how capacity is billed and scaled, not the latency of each read.',
      'An index helps different access patterns, not hot-key read latency.',
      'It works, but you’d have to write and maintain the caching logic yourself.',
    ],
    study: 'DAX vs ElastiCache, and the caching strategies lazy loading and write-through with TTLs.',
  },
  {
    id: 'q042', domain: 3, services: ['elasticache', 'autoscaling'],
    q: 'A web application stores user session data on each EC2 instance. When Auto Scaling terminates instances, users are logged out. Sessions must be shared across instances with sub-millisecond latency. What should the architect use?',
    options: [
      'Amazon ElastiCache (Valkey or Redis OSS) as a central session store',
      'Sticky sessions on the Application Load Balancer, with a long cookie duration',
      'Store sessions on each instance’s EBS volume',
      'Store sessions as objects in Amazon S3',
    ],
    answer: [0],
    why: [
      'An in-memory store outside the instances makes the web tier stateless. Valkey or Redis OSS add replication and Multi-AZ failover.',
      'Sticky sessions still lose the session when that instance terminates, and they unbalance load.',
      'The data still dies with the instance, or stays stuck on its volume.',
      'Too slow for per-request session reads.',
    ],
    study: 'Stateless web tiers: sessions in ElastiCache or DynamoDB. ElastiCache engines: Valkey and Redis OSS (replication, persistence, data structures) vs Memcached (simple, multithreaded, no replication).',
  },
  {
    id: 'q043', domain: 3, services: ['s3'],
    q: 'Users around the world upload large video files of 5–20 GB to a single S3 bucket in us-west-2. Uploads are slow and sometimes fail partway. What should the architect recommend?',
    options: [
      'Use multipart upload and enable S3 Transfer Acceleration.',
      'Upload each file with a single PUT request.',
      'Put a CloudFront distribution in front of the bucket with long cache TTLs.',
      'Ask users to ship drives with AWS Snowball.',
    ],
    answer: [0],
    why: [
      'Multipart upload sends parts in parallel and retries only the parts that fail. Transfer Acceleration routes uploads through the nearest edge location and over the AWS backbone.',
      'A single PUT is limited to 5 GB, and one failure restarts the whole upload.',
      'Caching helps downloads, not uploads.',
      'Unrealistic for many users uploading individual videos.',
    ],
    study: 'S3 upload performance: multipart upload (required over 5 GB, recommended over 100 MB, objects up to 5 TB), Transfer Acceleration, and per-prefix request rates.',
  },
  {
    id: 'q044', domain: 3, services: ['kinesis'], compare: 'messaging',
    q: 'A company collects thousands of clickstream events per second from its website. Several applications must process the same stream in real time, and the data must be replayable for up to 7 days. What should the architect use?',
    options: [
      'Amazon Kinesis Data Streams with 7-day retention and multiple consumers',
      'An Amazon SQS standard queue with one consumer per application',
      'Amazon Data Firehose delivering to S3 for each application',
      'An Amazon SNS standard topic with an HTTPS subscription per app',
    ],
    answer: [0],
    why: [
      'Data Streams keeps records in order per shard, lets many consumers read the same data (enhanced fan-out gives each its own throughput), and retention can be raised to 365 days for replay.',
      'Once a consumer deletes a message it’s gone, and each message goes to only one consumer.',
      'Firehose loads data into destinations. It has no replay and no custom real-time consumers.',
      'SNS standard topics don’t store messages for replay.',
    ],
    study: 'Kinesis Data Streams (shards, partition keys, retention, consumers) vs Data Firehose (managed delivery) vs Managed Service for Apache Flink (stream analytics).',
  },
  {
    id: 'q045', domain: 3, services: ['kinesis', 's3'],
    q: 'IoT devices send JSON telemetry. The company wants the data stored in S3 in near real time, converted to Apache Parquet, with no servers or shards to manage. What should the architect use?',
    options: [
      'Amazon Data Firehose with record format conversion to Parquet, delivering to S3',
      'Kinesis Data Streams with consumers on EC2 that convert and write Parquet files',
      'SQS with a Lambda function that writes each message to S3 as a JSON object',
      'AWS Database Migration Service',
    ],
    answer: [0],
    why: [
      'Firehose is serverless. It buffers by size and time, converts JSON to Parquet or ORC using a Glue table schema, and writes to S3.',
      'You’d manage shards, consumer servers and conversion code.',
      'One tiny file per message and custom conversion code. Poor for analytics.',
      'DMS migrates databases. It isn’t for device telemetry.',
    ],
    study: 'Amazon Data Firehose (formerly Kinesis Data Firehose): destinations, buffering hints, Lambda transforms and format conversion. It’s near real time, not sub-second.',
  },
  {
    id: 'q046', domain: 3, services: ['ec2'],
    q: 'A tightly coupled HPC simulation runs across 20 EC2 instances that exchange data constantly. It needs the lowest possible network latency and the highest throughput between nodes. What should the architect use?',
    options: [
      'A cluster placement group in a single Availability Zone',
      'A spread placement group',
      'A partition placement group',
      'Instances spread evenly across three Availability Zones',
    ],
    answer: [0],
    why: [
      'Cluster placement packs instances close together on the network inside one AZ, which gives the lowest latency and highest per-flow throughput. Add Elastic Fabric Adapter for MPI workloads.',
      'Spread puts each instance on separate hardware (max 7 per AZ per group). It’s for resilience, not speed.',
      'Partition groups isolate racks for big distributed systems like HDFS or Cassandra.',
      'Traffic between AZs adds latency.',
    ],
    study: 'Placement groups: cluster (performance), partition (large distributed systems), spread (small sets of critical instances). Also enhanced networking and EFA.',
  },
  {
    id: 'q047', domain: 3, services: ['ebs'],
    q: 'A self-managed database on EC2 needs a sustained 100,000 IOPS, sub-millisecond latency and 99.999% volume durability. Which EBS volume type should the architect choose?',
    options: [
      'Provisioned IOPS SSD io2 Block Express',
      'General Purpose SSD gp3 at maximum IOPS',
      'Throughput Optimized HDD st1',
      'Instance store NVMe volumes in a RAID 0 array',
    ],
    answer: [0],
    why: [
      'io2 Block Express is built for the most demanding databases, with sub-millisecond latency, very high IOPS per volume and 99.999% durability.',
      'gp3 suits most workloads, but a single volume can’t sustain 100,000 IOPS and its durability is 99.8–99.9%.',
      'HDD volumes are for large sequential throughput, not random IOPS.',
      'Very fast, but data is lost when the instance stops or fails, which fails the durability requirement.',
    ],
    study: 'EBS volume types and when to use each: gp3, io2 Block Express, st1 and sc1. gp3 lets you set IOPS and throughput independently of size.',
  },
  {
    id: 'q048', domain: 3, services: ['globalaccelerator', 'elb'],
    q: 'A multiplayer game uses UDP and runs on Network Load Balancers in two Regions. Players need consistently low latency, two static IP addresses the company can allow-list, and failover between Regions within seconds. What should the architect use?',
    options: [
      'AWS Global Accelerator with both NLBs as endpoints',
      'Amazon CloudFront in front of the NLBs',
      'Route 53 latency-based routing',
      'Elastic IP addresses on each NLB, with clients choosing between them',
    ],
    answer: [0],
    why: [
      'Global Accelerator gives two static anycast IPs, carries TCP and UDP over the AWS global network to the nearest healthy endpoint, and fails over in seconds without waiting for DNS caches.',
      'CloudFront is for HTTP(S) and WebSocket content. It doesn’t carry arbitrary UDP game traffic or provide static IPs.',
      'DNS answers are cached by clients, so failover is slower, and there are no static anycast IPs.',
      'This pushes routing and failover logic into the game clients.',
    ],
    study: 'Global Accelerator vs CloudFront: both use the edge, but Global Accelerator is for TCP/UDP, static IPs and fast failover, while CloudFront caches HTTP content.',
  },
  {
    id: 'q049', domain: 3, services: ['athena', 'glue', 's3'],
    q: 'The operations team wants to run ad hoc SQL queries on months of ALB access logs stored in S3, without loading data into a database or managing servers. What should the architect recommend?',
    options: [
      'Amazon Athena, with a table defined over the logs in the AWS Glue Data Catalog',
      'Load the logs into Amazon RDS each night and query them with SQL',
      'Provision an Amazon Redshift cluster and COPY the logs in for each analysis',
      'Launch an Amazon EMR cluster with Hive tables over the log location',
    ],
    answer: [0],
    why: [
      'Athena is serverless SQL that queries S3 directly. You define the table once and pay per data scanned.',
      'ETL work and a database to run, for logs you only query now and then.',
      'Overkill for ad hoc log queries, with a cluster to manage and pay for.',
      'Running clusters is unnecessary for simple SQL.',
    ],
    study: 'Athena with the Glue Data Catalog, partitioning, columnar formats and pay-per-TB-scanned pricing.',
  },
  {
    id: 'q050', domain: 3, services: ['elb', 'ecs'], compare: 'elb',
    q: 'A company runs microservices on Amazon ECS. Requests to `/api/*` must go to the API service and `/images/*` to the image service, all behind one public HTTPS endpoint. What should the architect use?',
    options: [
      'An Application Load Balancer with path-based rules forwarding to separate target groups',
      'A Network Load Balancer with one listener and target group per service port',
      'A Gateway Load Balancer with a target group per service',
      'Two load balancers, one per service, behind Route 53 weighted records',
    ],
    answer: [0],
    why: [
      'ALBs work at layer 7 and route by path, host, headers or query string to different target groups, which is ideal for microservices.',
      'NLBs work at layer 4. They don’t look at URL paths.',
      'GWLB is for inline network appliances such as firewalls.',
      'Weighted DNS splits traffic by percentage, not by path.',
    ],
    study: 'ALB vs NLB vs GWLB, and ALB features: host and path rules, HTTPS with SNI, Lambda targets, and authentication with Cognito or OIDC.',
  },
  {
    id: 'q051', domain: 3, services: ['lambda', 'apigateway'],
    q: 'A latency-sensitive API on API Gateway and Lambda shows occasional slow responses after quiet periods, caused by cold starts. The company needs consistently low latency. What should the architect configure?',
    options: [
      'Provisioned concurrency on the function’s alias',
      'A longer function timeout',
      'Reserved concurrency on the function',
      'An SQS queue between API Gateway and Lambda',
    ],
    answer: [0],
    why: [
      'Provisioned concurrency keeps a set number of execution environments initialised and ready, so requests skip the cold start. It costs extra while enabled.',
      'The timeout caps how long a run may take. It does nothing about start-up time.',
      'Reserved concurrency guarantees and caps capacity, but it doesn’t pre-warm anything.',
      'That makes the API asynchronous, which changes how clients use it.',
    ],
    study: 'Lambda concurrency: reserved vs provisioned. SnapStart reduces cold-start time for supported runtimes. Know the limits: 15-minute timeout and 10 GB memory.',
  },
  {
    id: 'q052', domain: 3, services: ['transitgateway', 'vpc', 'vpn'],
    q: 'A company has 60 VPCs across several accounts plus two data centres connected by VPN. Every network must be able to reach every other, and managing VPC peering has become unmanageable. What should the architect do?',
    options: [
      'Create a Transit Gateway, share it across accounts with AWS RAM, and attach every VPC and both VPNs.',
      'Create a full mesh of VPC peering connections, plus a VPN from each data centre to every VPC.',
      'Move all workloads into one large VPC shared with AWS RAM.',
      'Create interface endpoints in every VPC and share them with the other accounts using AWS RAM.',
    ],
    answer: [0],
    why: [
      'Transit Gateway is a regional hub with transitive routing. Each network attaches once, and route tables let you segment traffic.',
      'Peering is one-to-one and non-transitive. 60 VPCs would need 1,770 connections, and on-premises can’t route through a peering connection.',
      'This breaks account isolation and is a huge migration.',
      'PrivateLink exposes specific services. It doesn’t provide general network routing.',
    ],
    study: 'Transit Gateway: attachments (VPC, VPN, Direct Connect gateway, peering), route tables, ECMP over VPN, inter-Region peering and sharing with RAM.',
  },
  {
    id: 'q053', domain: 3, services: ['fsx', 's3'], compare: 'storage',
    q: 'A genomics company runs an HPC workload that needs a high-performance parallel file system with sub-millisecond latency. It reads input datasets from S3 and writes results back to S3. Which storage should the architect choose?',
    options: [
      'Amazon FSx for Lustre linked to the S3 bucket',
      'Amazon EFS with Max I/O performance mode',
      'Amazon FSx for Windows File Server with SSD storage',
      'Amazon S3 Glacier Flexible Retrieval',
    ],
    answer: [0],
    why: [
      'FSx for Lustre is built for HPC and ML. A data repository association lazily loads objects from S3 and exports results back.',
      'EFS is great shared NFS, but Lustre is the purpose-built parallel file system for this kind of throughput.',
      'This is SMB file sharing for Windows workloads, not HPC.',
      'Archive storage with retrieval times from minutes to hours.',
    ],
    study: 'The FSx family: Lustre (HPC, S3-linked), Windows File Server (SMB, AD), NetApp ONTAP (multi-protocol) and OpenZFS (NFS, low latency).',
  },
  {
    id: 'q054', domain: 3, services: ['fsx'], compare: 'storage',
    q: 'A company is moving Windows-based applications to AWS. They need a fully managed shared file system that uses SMB, integrates with Microsoft Active Directory and supports Windows ACLs. What should the architect choose?',
    options: [
      'Amazon FSx for Windows File Server',
      'Amazon EFS mounted on each Windows server',
      'Amazon S3 File Gateway with SMB shares',
      'EBS Multi-Attach volumes',
    ],
    answer: [0],
    why: [
      'A native Windows file server, fully managed, with SMB, AD integration, NTFS ACLs, DFS and Multi-AZ options.',
      'EFS uses NFS and supports Linux only.',
      'File Gateway gives on-premises clients NFS or SMB access to S3. It isn’t a native Windows file server in AWS.',
      'Block storage in one AZ, not a shared SMB file system.',
    ],
    study: 'Picking file storage: FSx for Windows for SMB and AD, EFS for Linux NFS, Storage Gateway for hybrid access to cloud storage.',
  },

  /* ---------------------------------------- Domain 4 · Cost-optimized -- */
  {
    id: 'q055', domain: 4, services: ['cost', 'ec2', 'lambda', 'fargate'], compare: 'pricing',
    q: 'A company runs steady compute 24/7 and will for at least 3 more years. It is moving parts of the workload from EC2 to Fargate and Lambda, and may change instance families and Regions. Which purchase option gives the biggest discount with that flexibility?',
    options: [
      'A 3-year Compute Savings Plan',
      'A 3-year EC2 Instance Savings Plan',
      'Standard Reserved Instances',
      'Spot Instances',
    ],
    answer: [0],
    why: [
      'Compute Savings Plans apply automatically across EC2 (any family, size, OS or Region), Fargate and Lambda, in exchange for a $/hour commitment.',
      'Deeper discount, but locked to one instance family in one Region, and it doesn’t cover Fargate or Lambda.',
      'Tied to specific instance attributes, and no Lambda or Fargate coverage.',
      'Cheap but interruptible, which doesn’t fit steady 24/7 work.',
    ],
    study: 'Savings Plans vs Reserved Instances vs Spot: commitment, flexibility and discount levels.',
  },
  {
    id: 'q056', domain: 4, services: ['ec2'], compare: 'pricing',
    q: 'A company runs nightly video transcoding jobs. The jobs are stateless, checkpoint their progress and can restart if interrupted. Which option has the lowest compute cost?',
    options: [
      'Spot Instances across multiple instance types',
      'On-Demand Instances in an Auto Scaling group',
      'Standard Reserved Instances for a 1-year term',
      'Dedicated Hosts',
    ],
    answer: [0],
    why: [
      'Spot offers up to 90% off On-Demand. Interruptible, checkpointed batch work is the ideal fit. Diversify instance types and use capacity-optimized allocation.',
      'Works, but you pay full price for interruptible work.',
      'You’d pay for 24/7 capacity to run a few hours a night.',
      'For licensing or compliance needs, and the most expensive option here.',
    ],
    study: 'Spot Instances: the 2-minute interruption notice, allocation strategies, Spot in Auto Scaling groups and EC2 Fleet, and mixing On-Demand with Spot.',
  },
  {
    id: 'q057', domain: 4, services: ['s3'],
    q: 'Application logs in S3 are queried often for the first 30 days, rarely from 30 days to 1 year, and must be kept for 7 years for audits. After the first year, retrieval within 48 hours is acceptable. What is the most cost-effective storage plan?',
    options: [
      'Lifecycle: Standard → Standard-IA at 30 days → Deep Archive at 365 days → expire at 7 years',
      'Keep everything in S3 Standard and delete logs manually after 7 years',
      'Move every log to Glacier Deep Archive on day 1 and restore logs when they need querying',
      'Store all logs in S3 One Zone-IA for 7 years, then expire them with a lifecycle rule',
    ],
    answer: [0],
    why: [
      'Each phase uses the cheapest class that meets its access pattern. Deep Archive is the lowest-cost storage and its bulk retrieval completes within 48 hours.',
      'You pay the highest price for data nobody reads.',
      'Retrieval takes hours, but logs are queried often in the first month.',
      'One Zone-IA is a poor fit for audit data, and it costs far more than Deep Archive over 6 years.',
    ],
    study: 'S3 storage classes, minimum storage durations (30, 90 and 180 days), retrieval times and fees, and lifecycle transitions and expiration.',
  },
  {
    id: 'q058', domain: 4, services: ['s3'],
    q: 'A data lake holds petabytes of objects with unpredictable access patterns. Some files go cold for months and then become popular again. The team wants storage costs optimised automatically, with no retrieval fees or operational work. Which storage class should they use?',
    options: [
      'S3 Intelligent-Tiering',
      'S3 Standard-IA',
      'A lifecycle rule to Glacier Flexible Retrieval after 30 days',
      'A custom script that reads access logs and moves objects',
    ],
    answer: [0],
    why: [
      'Intelligent-Tiering moves each object between access tiers based on its own usage, with no retrieval fees, for a small monitoring fee per object.',
      'Standard-IA charges a retrieval fee every time cold data becomes hot again.',
      'Retrieval delays and fees when files become popular.',
      'Operational work you don’t need to do.',
    ],
    study: 'S3 Intelligent-Tiering tiers (frequent, infrequent after 30 days, archive instant after 90 days, plus optional archive tiers). Objects under 128 KB aren’t auto-tiered.',
  },
  {
    id: 'q059', domain: 4, services: ['vpcendpoints', 'vpc', 's3'],
    q: 'EC2 instances in private subnets move several terabytes a day to and from S3 in the same Region through a NAT gateway, and the NAT gateway’s data processing charges are high. How can the architect cut this cost?',
    options: [
      'Create an S3 gateway VPC endpoint and add it to the private subnets’ route tables.',
      'Create an S3 interface VPC endpoint in each private subnet with private DNS enabled.',
      'Move the instances to public subnets with public IPs.',
      'Replace the NAT gateway with a larger NAT instance.',
    ],
    answer: [0],
    why: [
      'Gateway endpoints for S3 and DynamoDB are free and add a route in the route table, so S3 traffic bypasses the NAT gateway and its per-GB charge.',
      'It works, but interface endpoints have hourly and per-GB charges. The gateway endpoint is free.',
      'This exposes the instances to the internet to save money, which is a bad trade.',
      'More operational work, a single point of failure, and you still pay for the traffic.',
    ],
    study: 'Gateway vs interface endpoints for S3. Interface endpoints are needed for on-premises or cross-Region access.',
  },
  {
    id: 'q060', domain: 4, services: ['lambda', 'apigateway', 'dynamodb'],
    q: 'A startup’s internal API receives a few hundred requests a day, with unpredictable bursts and long idle periods. It runs on two always-on EC2 instances and an RDS instance. Which architecture has the lowest cost and least operational work?',
    options: [
      'API Gateway + AWS Lambda + DynamoDB on-demand',
      'Reserved Instances for the existing EC2 and RDS instances',
      'Larger EC2 instances to absorb the bursts',
      'Amazon ECS on EC2 with a cluster that is always on',
    ],
    answer: [0],
    why: [
      'You pay per request, with nothing running while idle, and scaling for bursts is automatic. There are no servers to patch.',
      'Cheaper per hour, but you still pay for idle capacity around the clock.',
      'Pays even more for idle time.',
      'Still always-on infrastructure to pay for and manage.',
    ],
    study: 'Serverless pricing: Lambda (requests + GB-seconds), API Gateway (HTTP APIs cost less than REST APIs) and DynamoDB on-demand vs provisioned capacity.',
  },
  {
    id: 'q061', domain: 4, services: ['aurora'],
    q: 'Development and test environments use Amazon Aurora MySQL databases that are busy only a few hours a day, at unpredictable times, and idle the rest. How can the architect reduce database cost with minimal management?',
    options: [
      'Use Aurora Serverless v2, which scales capacity with load and can pause when idle.',
      'Move to a larger provisioned instance class with Reserved Instance pricing.',
      'Add Aurora Replicas.',
      'Migrate to self-managed MySQL on EC2 and stop the instances overnight.',
    ],
    answer: [0],
    why: [
      'Serverless v2 scales in fine-grained capacity units (ACUs) and can scale to zero with auto-pause, so idle hours cost almost nothing.',
      'You’d pay more for capacity that sits idle.',
      'More instances means more cost.',
      'More operational work, and the instance still runs while idle.',
    ],
    study: 'Aurora Serverless v2 (ACUs, scaling to zero) vs provisioned instances, and when to use each.',
  },
  {
    id: 'q062', domain: 4, services: ['cost', 'ec2', 'cloudwatch'],
    q: 'Finance suspects many EC2 instances are oversized. The team wants data-driven recommendations for better instance types based on actual utilisation. Which service should they use?',
    options: [
      'AWS Compute Optimizer',
      'AWS Budgets',
      'AWS Pricing Calculator',
      'AWS CloudTrail',
    ],
    answer: [0],
    why: [
      'Compute Optimizer analyses CloudWatch metrics with machine learning and recommends right-sized instances, Auto Scaling groups, EBS volumes, Lambda memory and more. Install the CloudWatch agent to include memory.',
      'Budgets alert on spend. They don’t analyse utilisation.',
      'For estimating costs of planned architectures, not analysing running ones.',
      'Audits API calls. It has nothing to do with utilisation.',
    ],
    study: 'Cost tools by job: Compute Optimizer (right-sizing), Cost Explorer (analysis), Budgets (alerts and actions), Cost Anomaly Detection and Trusted Advisor.',
  },
  {
    id: 'q063', domain: 4, services: ['cost'],
    q: 'A company wants an alert when its forecasted monthly AWS spend is likely to exceed $10,000, and wants dev instances stopped automatically if actual spend goes over that amount. What should the architect use?',
    options: [
      'AWS Budgets with forecast and actual alerts, plus a budget action to stop the dev instances',
      'AWS Cost Explorer with a saved report the team checks each morning',
      'AWS Trusted Advisor cost optimization checks with weekly email notifications',
      'S3 Storage Lens',
    ],
    answer: [0],
    why: [
      'Budgets alert on actual or forecasted values through email or SNS, and budget actions can apply IAM or SCP policies or stop EC2 and RDS instances.',
      'Great for analysis and forecasting, but it doesn’t alert or act on its own.',
      'Recommendations only, with no alerts or actions tied to a spend threshold.',
      'Analyses S3 storage usage only.',
    ],
    study: 'AWS Budgets (alerts and actions), cost allocation tags, Cost and Usage Reports / Data Exports, and Cost Anomaly Detection.',
  },
  {
    id: 'q064', domain: 4, services: ['athena', 'glue'],
    q: 'Athena queries on a 50 TB CSV dataset in S3 are expensive because each query scans the whole dataset, even though most queries filter by date. How should the architect reduce cost?',
    options: [
      'Convert the data to compressed Parquet and partition it by date.',
      'Move the data to S3 Standard-IA to lower the storage cost per query.',
      'Increase the workgroup’s data usage limit.',
      'Load the data into Amazon RDS.',
    ],
    answer: [0],
    why: [
      'Athena bills per byte scanned. Partitions let queries skip whole date folders, Parquet reads only the needed columns, and compression shrinks what’s left. Glue ETL or Athena CTAS can do the conversion.',
      'Storage class doesn’t change bytes scanned, and you’d add retrieval fees.',
      'That raises the cap. It doesn’t reduce cost.',
      'Not built for 50 TB of analytics.',
    ],
    study: 'Athena cost and performance: partitioning (and partition projection), columnar formats, compression and workgroup limits.',
  },
  {
    id: 'q065', domain: 4, services: ['snow', 'datasync'],
    q: 'A company must migrate 500 TB of archived data from its data centre to S3 within 4 weeks. Its 200 Mbps internet connection is already heavily used. What is the most cost-effective approach?',
    options: [
      'Use several AWS Snowball Edge Storage Optimized devices.',
      'Use AWS DataSync over the existing internet connection.',
      'Order a 10 Gbps AWS Direct Connect connection.',
      'Use S3 Transfer Acceleration.',
    ],
    answer: [0],
    why: [
      'At 200 Mbps, 500 TB would take more than 200 days even with the whole link. Shipping devices moves it in weeks without touching the network.',
      'DataSync is excellent for online transfers, but it’s still limited by the 200 Mbps link.',
      'Direct Connect usually takes weeks to provision and is expensive for a one-time move.',
      'Still limited by the 200 Mbps local link.',
    ],
    study: 'Rule of thumb: if a network transfer would take more than about a week, consider an offline transfer. In real projects, note that Snowball Edge has been closed to new customers since 7 November 2025; AWS now points new customers to DataSync, AWS Data Transfer Terminal or partner solutions. The exam may still use Snowball as the offline answer. Use DataSync for scheduled or incremental online transfers.',
  },
  {
    id: 'q066', domain: 4, services: ['ec2', 'eventbridge', 'autoscaling'],
    q: 'Development EC2 instances run 24/7, but developers only use them from 8 AM to 6 PM on weekdays. How can the company reduce cost with minimal effort?',
    options: [
      'Stop the instances outside working hours on a schedule (EventBridge Scheduler or Instance Scheduler on AWS).',
      'Buy 1-year Reserved Instances for the dev instances to discount their 24/7 running.',
      'Switch the dev instances to Spot Instances and leave them running 24/7 at the lower price.',
      'Move to larger instances so work finishes faster.',
    ],
    answer: [0],
    why: [
      '50 of 168 weekly hours is about 30% usage, so stopping off-hours removes roughly 70% of instance-hours. Stopped instances still pay for EBS storage.',
      'A discount on 24/7 capacity they don’t use 70% of the time.',
      'Cheaper per hour but still runs 24/7, and interruptions disrupt developers’ environments.',
      'Bigger instances cost more per hour.',
    ],
    study: 'Scheduling non-production resources: EventBridge Scheduler, Instance Scheduler on AWS, and scheduled scaling for Auto Scaling groups.',
  },
  {
    id: 'q067', domain: 4, services: ['ebs', 'cost'],
    q: 'A cost review shows high EBS spend. Which TWO actions reduce EBS cost without hurting the performance of running applications? (Choose two.)',
    options: [
      'Delete unattached volumes and old snapshots that are no longer needed.',
      'Migrate gp2 volumes to gp3 and provision only the IOPS and throughput needed.',
      'Convert all volumes to io2.',
      'Increase volume sizes to earn more burst credits.',
      'Enable Multi-Attach on all volumes.',
    ],
    answer: [0, 1],
    why: [
      'Orphaned volumes and stale snapshots cost money for nothing. Data Lifecycle Manager can automate snapshot retention.',
      'gp3 costs less per GB than gp2 and includes a 3,000 IOPS / 125 MiB/s baseline regardless of size, so most volumes perform the same or better for less.',
      'io2 is the most expensive volume type.',
      'You’d pay for capacity you don’t need.',
      'A feature for clustered apps, not a cost saving.',
    ],
    study: 'EBS cost levers: gp2 → gp3, deleting unattached volumes, snapshot lifecycle and the Snapshots Archive tier, and right-sizing with Compute Optimizer.',
  },
  {
    id: 'q068', domain: 4, services: ['rds', 'cost'], compare: 'pricing',
    q: 'A production Amazon RDS for MySQL database runs 24/7 with steady load and will be needed for at least 3 more years. How can the company reduce its cost?',
    options: [
      'Purchase RDS Reserved Instances for a 3-year term.',
      'Run the database on Spot capacity with Multi-AZ for safety.',
      'Stop the database every night.',
      'Buy a Compute Savings Plan for the database’s usage.',
    ],
    answer: [0],
    why: [
      'Reserved Instances give a large discount for steady databases, and most engines are size-flexible within an instance family.',
      'RDS has no Spot option.',
      'Production must run 24/7, and stopped RDS instances restart automatically after 7 days.',
      'Compute Savings Plans cover EC2, Fargate and Lambda, not RDS.',
    ],
    study: 'Discount options per service: RDS, ElastiCache, Redshift and OpenSearch have Reserved Instances, while Savings Plans cover compute.',
  },
];

const SAA_QUESTIONS = [...CORE, ...SECURE, ...RESILIENT, ...PERFORMANCE, ...COST, ...AI_DB, ...ANALYTICS_MIGRATION];
SAA_QUESTIONS.forEach(q => { q.exam = 'saa'; });

const AIF_DOMAINS = [
  { id: 1, name: 'AI & ML basics', full: 'Fundamentals of AI and ML', weight: 20 },
  { id: 2, name: 'Generative AI', full: 'Fundamentals of Generative AI', weight: 24 },
  { id: 3, name: 'Foundation models', full: 'Applications of Foundation Models', weight: 28 },
  { id: 4, name: 'Responsible AI', full: 'Guidelines for Responsible AI', weight: 14 },
  { id: 5, name: 'Security', full: 'Security, Compliance, and Governance for AI Solutions', weight: 14 },
];

// Each exam has its own questions, domains and rules. The app shows one at a time.
// key: prefix for readiness history (SAA keeps plain domain ids for older saved progress).
export const EXAMS = {
  saa: {
    id: 'saa', code: 'SAA-C03', name: 'AWS Certified Solutions Architect – Associate',
    questions: SAA_QUESTIONS, domains: SAA_DOMAINS, q: 65, min: 130, pass: 720, target: 72, key: '',
    hasServices: true,
  },
  aif: {
    id: 'aif', code: 'AIF-C01', name: 'AWS Certified AI Practitioner',
    questions: AIF_QUESTIONS, domains: AIF_DOMAINS, q: 65, min: 90, pass: 700, target: 70, key: 'aif',
    hasServices: false,
  },
};
export const EXAM_LIST = Object.values(EXAMS);

// Live bindings: every module that imports these sees the current exam.
export let EXAM = EXAMS.saa;
export let QUESTIONS = EXAM.questions;
export let DOMAINS = EXAM.domains;
export function setExam(id) {
  EXAM = EXAMS[id] || EXAMS.saa;
  QUESTIONS = EXAM.questions;
  DOMAINS = EXAM.domains;
}
export const examOf = id => EXAMS[id] || EXAMS.saa;

/** Key for a domain's readiness history, e.g. 1 for SAA, 'aif1' for AIF-C01. */
export const domainKey = (examId, domain) => `${examOf(examId).key}${domain}`;

const byId = new Map(EXAM_LIST.flatMap(e => e.questions).map(q => [q.id, q]));
export const qById = id => byId.get(id);
