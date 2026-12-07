// Analytics (OpenSearch, QuickSight, Lake Formation, Flink, MSK) and migration
// (MGN, DRS, Transfer Family, VMware) — extra question bank.
// Same format as data/questions.js. Ids q601–q699.

export const ANALYTICS_MIGRATION = [
  /* ------------------------------------------------------- OpenSearch -- */
  {
    id: 'q601', domain: 3, services: ['opensearch', 'dynamodb'],
    q: 'A product catalogue is stored in DynamoDB with the product ID as the key. Customers now need a search box that finds products by any word in the name or description, including partial matches, ranked by relevance. What should the architect add?',
    options: [
      'Index the catalogue in Amazon OpenSearch Service, kept in sync from DynamoDB, and search there.',
      'Add a global secondary index on the description attribute and query it with a contains filter.',
      'Run a DynamoDB Scan with a filter expression for each search request from the website.',
      'Put Amazon ElastiCache in front of DynamoDB and cache the results of every search.',
    ],
    answer: [0],
    why: [
      '**OpenSearch** is built for full-text, partial-match and relevance-ranked search. Keep DynamoDB as the source of truth and sync a copy (DynamoDB Streams → Lambda, or a zero-ETL integration).',
      'A GSI needs an exact key value. It can’t do full-text or partial-match search on long text.',
      'Scans read the whole table for every search, which is slow and expensive.',
      'A cache speeds up repeated lookups, but it can’t perform text search.',
    ],
    study: 'Search pattern: database as system of record + OpenSearch for search. DynamoDB zero-ETL integration with OpenSearch.',
  },
  {
    id: 'q602', domain: 3, services: ['opensearch', 'cloudwatch'],
    q: 'An operations team wants to search and visualise application logs from many Lambda functions in near real time, with interactive dashboards and free-text queries across all log fields. Which solution fits best?',
    options: [
      'Subscribe the CloudWatch Logs groups to Amazon OpenSearch Service and use OpenSearch Dashboards.',
      'Export the logs to S3 once a day and run Amazon Athena queries over the exported files.',
      'Send the logs to an SQS queue and have a worker print matching lines to a dashboard.',
      'Store every log line as an item in DynamoDB and query it by function name.',
    ],
    answer: [0],
    why: [
      'A **CloudWatch Logs subscription** streams logs to **OpenSearch**, which indexes every field for free-text search and powers interactive **Dashboards**.',
      'Daily exports aren’t near real time, and Athena isn’t interactive log exploration.',
      'Queues aren’t searchable stores, so this is custom work with no search engine.',
      'DynamoDB can’t do free-text search across fields.',
    ],
    study: 'Log analytics options: CloudWatch Logs Insights, OpenSearch (Dashboards), Athena on S3 exports.',
  },
  {
    id: 'q603', domain: 4, services: ['opensearch'],
    q: 'An OpenSearch Service domain keeps 18 months of log indexes on hot data nodes. Logs older than 30 days are searched only a few times a month, and storage is now the largest cost. How can the team reduce cost while keeping the old logs searchable?',
    options: [
      'Move indexes older than 30 days to UltraWarm (and later cold storage).',
      'Delete indexes older than 30 days and re-ingest them when needed.',
      'Add more hot data nodes so older searches complete faster.',
      'Switch the domain’s storage to Provisioned IOPS EBS volumes.',
    ],
    answer: [0],
    why: [
      '**UltraWarm** and **cold storage** keep rarely searched indexes on cheaper S3-backed storage, while they stay searchable.',
      'Deleting loses the data, and re-ingesting is slow and manual.',
      'More hot nodes increase cost.',
      'Faster disks cost more and don’t help rarely used data.',
    ],
    study: 'OpenSearch storage tiers: hot, UltraWarm, cold; index state management policies to move indexes automatically.',
  },

  /* ------------------------------------------------------- QuickSight -- */
  {
    id: 'q604', domain: 3, services: ['quicksight', 'athena', 'redshift'],
    q: 'Business users want interactive dashboards with charts and filters over sales data stored in Amazon Redshift and in S3 (queried with Athena). They don’t write SQL, and the company doesn’t want to run BI servers. What should it use?',
    options: [
      'Amazon QuickSight dashboards connected to Redshift and Athena.',
      'Amazon OpenSearch Dashboards over a copy of the sales data.',
      'Amazon Athena saved queries shared with each business user.',
      'Amazon EMR notebooks that generate charts for each team.',
    ],
    answer: [0],
    why: [
      '**QuickSight** is serverless BI: it connects to Redshift and Athena and gives non-technical users interactive dashboards.',
      'OpenSearch Dashboards is aimed at log and search analytics, not business reporting on a warehouse.',
      'Saved queries still require SQL and don’t give interactive charts.',
      'Notebooks are for data engineers and need clusters.',
    ],
    study: 'Analytics stack: S3 + Glue + Athena / Redshift for querying, QuickSight for dashboards.',
  },
  {
    id: 'q605', domain: 1, services: ['quicksight'],
    q: 'A company shares one QuickSight sales dashboard with 40 regional managers. Each manager must see only the rows for their own region, and the company doesn’t want 40 copies of the dashboard. What should it configure?',
    options: [
      'Row-level security on the dataset, using a rules table that maps each user to a region.',
      'A separate dashboard and dataset for each region, shared with one manager each.',
      'An IAM policy that denies access to the other regions’ rows in Redshift.',
      'A bucket policy on the S3 source data that filters rows by the user’s region.',
    ],
    answer: [0],
    why: [
      '**Row-level security** filters the data per user or group from a rules dataset, so one dashboard serves everyone.',
      'This works but creates 40 copies to maintain, which the company wants to avoid.',
      'IAM policies don’t filter individual rows in query results.',
      'Bucket policies control access to objects, not rows inside them.',
    ],
    study: 'QuickSight security: row-level and column-level security, sharing, embedding.',
  },
  {
    id: 'q606', domain: 3, services: ['quicksight'],
    q: 'A SaaS company wants to show each customer interactive analytics dashboards inside its own web application, without building a charting system or managing BI servers. What should it use?',
    options: [
      'Amazon QuickSight embedded dashboards.',
      'Amazon CloudWatch dashboards shared publicly.',
      'Amazon Athena with results written to S3.',
      'Amazon Kendra with a custom search page.',
    ],
    answer: [0],
    why: [
      '**Embedded** QuickSight dashboards run inside your app, and row-level security keeps each customer’s data separate.',
      'CloudWatch dashboards show operational metrics, not customer-facing business analytics.',
      'Athena returns query results, not interactive dashboards.',
      'Kendra searches documents.',
    ],
    study: 'QuickSight embedding and multi-tenant patterns.',
  },

  /* --------------------------------------------------- Lake Formation -- */
  {
    id: 'q607', domain: 1, services: ['lakeformation', 'athena', 'emr'],
    q: 'A data lake in S3 is queried by analysts through Athena, Redshift Spectrum and EMR. Some analysts must not see columns containing personal data, and permissions should be managed in one place rather than in each tool. What should the architect use?',
    options: [
      'AWS Lake Formation, granting column-level permissions on the catalog tables.',
      'S3 bucket policies that deny access to the objects holding personal data.',
      'Separate IAM roles in each analytics service, each with its own policies.',
      'Amazon Macie, which hides personal data from analysts automatically.',
    ],
    answer: [0],
    why: [
      '**Lake Formation** manages **fine-grained** (column, row, cell) permissions centrally, and Athena, Redshift Spectrum and EMR enforce them.',
      'Columns live inside the same objects, so bucket policies can’t hide individual columns.',
      'This means duplicated policies in many places, which is what they want to avoid, and IAM can’t hide columns either.',
      'Macie finds sensitive data; it doesn’t control what analysts can query.',
    ],
    study: 'Lake Formation permissions: table, column, row and cell level; LF-Tags; integration with analytics services.',
  },
  {
    id: 'q608', domain: 1, services: ['lakeformation'],
    q: 'A central data team owns a governed data lake in one AWS account. Analysts in three other accounts need read access to some tables, without copying the data and with permissions controlled by the central team. What is the best approach?',
    options: [
      'Grant cross-account access to the tables with Lake Formation.',
      'Replicate the S3 buckets into each analyst account nightly.',
      'Create IAM users for the analysts in the central account.',
      'Export the tables to CSV and email them to each team.',
    ],
    answer: [0],
    why: [
      '**Lake Formation** shares catalog tables across accounts with fine-grained permissions, and the data stays in place.',
      'Copies drift out of date, add storage cost and lose central control.',
      'IAM users in another account mean long-term credentials and poor governance.',
      'Emailing extracts is insecure and unmanageable.',
    ],
    study: 'Data mesh and cross-account sharing with Lake Formation (and AWS RAM behind the scenes).',
  },
  {
    id: 'q609', domain: 3, services: ['lakeformation', 'glue', 's3'],
    q: 'A company wants to set up a new data lake on S3 within days, loading data from several on-premises relational databases and catalogueing it for Athena, with governance built in. What helps it do this fastest?',
    options: [
      'AWS Lake Formation blueprints, which create the ingestion workflows and catalog entries.',
      'Writing custom Python scripts on EC2 to export each table to S3 every night.',
      'Amazon Kinesis Data Streams with a stream for every database table.',
      'Amazon QuickSight connected directly to each on-premises database.',
    ],
    answer: [0],
    why: [
      '**Blueprints** generate Glue workflows that load data from databases into S3 and register it in the catalog, with Lake Formation permissions applied.',
      'This works but takes much longer, and governance must be built separately.',
      'Streams are for real-time events, not bulk loading database tables into a lake.',
      'QuickSight visualises data; it doesn’t build a data lake.',
    ],
    study: 'Building a data lake: Lake Formation blueprints, Glue crawlers and jobs, Athena on top.',
  },

  /* ------------------------------------------------- Flink / streaming -- */
  {
    id: 'q610', domain: 3, services: ['flink', 'kinesis'], compare: 'streaming',
    q: 'Clickstream events flow into a Kinesis data stream. The business wants page-view counts per minute and an alert within seconds when traffic to any page jumps abnormally. Which service should process the stream?',
    options: [
      'Amazon Managed Service for Apache Flink, reading from the stream.',
      'Amazon Athena queries over the stream, run every minute.',
      'Amazon Data Firehose delivering the events to S3 every 15 minutes.',
      'AWS Glue batch jobs that run on an hourly schedule.',
    ],
    answer: [0],
    why: [
      '**Managed Service for Apache Flink** computes windowed aggregations and detects anomalies continuously as events arrive.',
      'Athena queries data at rest in S3. It doesn’t read Kinesis streams.',
      'Firehose delivers data, it doesn’t analyse it, and 15-minute buffering is too slow.',
      'Hourly batches can’t alert within seconds.',
    ],
    study: 'Real-time analytics: Kinesis Data Streams / MSK → Managed Service for Apache Flink.',
  },
  {
    id: 'q611', domain: 3, services: ['flink', 'kinesis'], compare: 'streaming',
    q: 'IoT data currently goes straight into Amazon Data Firehose, which writes it to S3. The team now also wants real-time rolling averages computed with Apache Flink. What change is needed?',
    options: [
      'Send the data to a Kinesis data stream; have Flink and Firehose both read from it.',
      'Point the Flink application at the existing Firehose delivery stream as its source.',
      'Shorten the Firehose buffer to the minimum and run Athena on the S3 files.',
      'Replace Firehose with an SNS topic and subscribe the Flink application to it.',
    ],
    answer: [0],
    why: [
      'Flink reads from **Kinesis Data Streams** (or MSK). With a stream in front, Flink and Firehose can both consume the same data.',
      'Firehose can’t be a source for Managed Service for Apache Flink.',
      'Athena on files is still batch, not real-time rolling averages.',
      'Flink applications read from streams (Kinesis Data Streams, MSK); they can’t subscribe to SNS topics, which keep no history.',
    ],
    study: 'Which services can read from Firehose (none: it only delivers) vs from Kinesis Data Streams (many consumers).',
  },
  {
    id: 'q612', domain: 3, services: ['flink', 'kinesis'], compare: 'streaming',
    q: 'A clickstream arrives in a Kinesis data stream. The company needs live 5-minute rolling metrics, and it also wants every raw event stored in S3 for later analysis, with as little custom code as possible. Which TWO services should consume the stream? (Choose two.)',
    options: [
      'Amazon Managed Service for Apache Flink, to compute the rolling metrics.',
      'Amazon Data Firehose, to deliver the raw events to S3.',
      'Amazon SQS, to hold every event until it is processed.',
      'AWS Glue crawlers, to read each event as it arrives.',
      'Amazon QuickSight, to compute the rolling metrics.',
    ],
    answer: [0, 1],
    why: [
      '**Flink** handles the real-time windowed metrics.',
      '**Firehose** delivers the raw stream to S3 with no code, batching and compressing it.',
      'Adding a queue duplicates what the stream already does.',
      'Crawlers catalogue data at rest; they don’t consume streams.',
      'QuickSight visualises results but doesn’t compute on streams.',
    ],
    study: 'Fan-out from Kinesis Data Streams: processing (Flink, Lambda) and delivery (Firehose) side by side.',
  },

  /* -------------------------------------------------------------- MSK -- */
  {
    id: 'q613', domain: 3, services: ['msk'], compare: 'streaming',
    q: 'A company runs a self-managed Apache Kafka cluster on EC2. Its producers and consumers use Kafka client libraries, and it wants AWS to manage the brokers with no code changes. What should it migrate to?',
    options: [
      'Amazon MSK.',
      'Amazon Kinesis Data Streams.',
      'Amazon SQS FIFO queues.',
      'Amazon EventBridge.',
    ],
    answer: [0],
    why: [
      '**MSK** is managed Apache Kafka, so existing Kafka clients keep working.',
      'Kinesis has its own API, so producers and consumers would need rewriting.',
      'SQS is a queue with a different API and model.',
      'EventBridge is an event bus, not Kafka compatible.',
    ],
    study: 'MSK vs Kinesis Data Streams: Kafka compatibility vs AWS-native simplicity.',
  },
  {
    id: 'q614', domain: 3, services: ['msk'],
    q: 'A team needs Apache Kafka for a new event-driven app but doesn’t want to choose broker sizes or plan storage and partitions capacity in advance. Traffic is unpredictable. Which option fits best?',
    options: [
      'Amazon MSK Serverless.',
      'Amazon MSK provisioned with the largest brokers.',
      'Kafka on EC2 in an Auto Scaling group.',
      'Amazon MQ with the ActiveMQ engine.',
    ],
    answer: [0],
    why: [
      '**MSK Serverless** runs Kafka without sizing or scaling brokers yourself; capacity adjusts to demand.',
      'Oversized brokers waste money and still need capacity planning.',
      'Self-managing Kafka is exactly what they want to avoid, and brokers don’t autoscale cleanly.',
      'Amazon MQ runs ActiveMQ or RabbitMQ, not Kafka.',
    ],
    study: 'MSK provisioned vs MSK Serverless; Amazon MQ for JMS/AMQP/MQTT brokers.',
  },
  {
    id: 'q615', domain: 3, services: ['msk', 's3'],
    q: 'Events in an Amazon MSK topic must be continuously written to S3 for long-term storage, using standard Kafka connectors and without running servers for them. What should the architect use?',
    options: [
      'MSK Connect with an S3 sink connector.',
      'A Lambda function polling S3 for new topics.',
      'Amazon Data Firehose reading the S3 bucket.',
      'AWS DataSync copying the broker volumes.',
    ],
    answer: [0],
    why: [
      '**MSK Connect** runs Kafka Connect connectors as a managed service, and a sink connector writes topic data to S3.',
      'Polling S3 doesn’t read from Kafka topics.',
      'Firehose would need the data as its input; reading the bucket is backwards.',
      'Copying broker disks isn’t a way to export topic data.',
    ],
    study: 'MSK Connect, and other MSK consumers: Lambda, Flink, Glue streaming.',
  },

  /* -------------------------------------------- Application Migration -- */
  {
    id: 'q616', domain: 3, services: ['mgn'], compare: 'migration',
    q: 'A company must move 200 VMware and physical servers from its data centre to EC2 within three months. Applications must not be changed, and each cutover can only have a few minutes of downtime. What should it use?',
    options: [
      'AWS Application Migration Service with continuous replication and planned cutovers.',
      'AWS DataSync to copy each server’s file systems to EFS, then rebuild the servers.',
      'AWS Database Migration Service for every server, with change data capture.',
      'Export each VM as an image file, copy it to S3 and import it one at a time.',
    ],
    answer: [0],
    why: [
      '**Application Migration Service** replicates whole servers continuously and launches them on EC2 at cutover with minutes of downtime and no app changes.',
      'DataSync copies files, not bootable servers, so every server would be rebuilt by hand.',
      'DMS migrates databases, not whole servers.',
      'Image export and import is slow, manual, and causes long downtime for 200 servers.',
    ],
    study: 'Rehost with MGN: replication agents, staging area, test and cutover launches.',
  },
  {
    id: 'q617', domain: 4, services: ['mgn'],
    q: 'While Application Migration Service replicates 50 servers ahead of their cutover dates, the finance team asks why the AWS bill is so low. What explains the low cost during replication?',
    options: [
      'Data replicates into a staging area of small instances and low-cost EBS volumes, not full-size servers.',
      'Replicated servers run on Spot Instances until cutover, then switch to On-Demand automatically.',
      'Replication stores everything in S3 Glacier Deep Archive until the cutover launch.',
      'AWS bills migrations only after the last server is cut over.',
    ],
    answer: [0],
    why: [
      'MGN keeps a **lightweight staging area**: a few small replication servers and cheap EBS volumes. Full-size instances launch only for tests and cutover.',
      'The source servers aren’t running in AWS yet, on Spot or otherwise.',
      'Data must stay on block storage to launch quickly; Deep Archive takes hours to restore.',
      'Resources used are billed as you go.',
    ],
    study: 'How MGN and DRS keep costs low with a staging area.',
  },
  {
    id: 'q618', domain: 3, services: ['mgn', 'dms'], compare: 'migration',
    q: 'A company is moving to AWS. It wants its application servers lifted and shifted unchanged, and its Oracle database moved to Aurora PostgreSQL with minimal downtime. Which TWO services should it use? (Choose two.)',
    options: [
      'AWS Application Migration Service, for the application servers.',
      'AWS Database Migration Service with schema conversion, for the database.',
      'AWS DataSync, for the Oracle database files.',
      'AWS Transfer Family, for the application servers.',
      'AWS Elastic Disaster Recovery, for the database.',
    ],
    answer: [0, 1],
    why: [
      '**MGN** rehosts the application servers as they are.',
      '**DMS** with schema conversion handles the engine change (Oracle → PostgreSQL), and CDC keeps downtime short.',
      'Copying database files doesn’t convert the engine.',
      'Transfer Family moves files over SFTP, not servers.',
      'DRS is for disaster recovery, not an engine migration.',
    ],
    study: 'Pick the tool per workload: MGN for servers, DMS (+ schema conversion) for databases, DataSync for files.',
  },

  /* ---------------------------------------------- Elastic Disaster Recovery -- */
  {
    id: 'q619', domain: 2, services: ['drs'], compare: 'migration',
    q: 'A company wants disaster recovery for 60 on-premises servers in AWS. It needs an RPO of seconds and an RTO under 30 minutes, but doesn’t want to pay for running servers in AWS until a disaster happens. What should it use?',
    options: [
      'AWS Elastic Disaster Recovery.',
      'Nightly AWS Backup jobs to S3.',
      'A warm standby of all 60 servers.',
      'AWS DataSync scheduled every hour.',
    ],
    answer: [0],
    why: [
      '**DRS** replicates continuously (RPO of seconds) into a cheap staging area and launches recovery instances in minutes only when needed.',
      'Nightly backups mean an RPO of up to a day, and restores take longer.',
      'A warm standby keeps servers running all the time, which they don’t want to pay for.',
      'Hourly file copies give an RPO of an hour and don’t recover whole servers.',
    ],
    study: 'DRS vs AWS Backup vs pilot light / warm standby: RPO, RTO and cost.',
  },
  {
    id: 'q620', domain: 2, services: ['drs'],
    q: 'Ransomware encrypted several on-premises servers protected by AWS Elastic Disaster Recovery. The encrypted data has already replicated to AWS. How can the company recover clean servers?',
    options: [
      'Launch recovery instances from a point-in-time snapshot taken before the attack.',
      'Launch recovery instances from the latest replicated state of each server.',
      'Restore the servers from the DRS staging area’s EBS volumes as they are now.',
      'Ask AWS Support to roll back the replication by a few hours.',
    ],
    answer: [0],
    why: [
      'DRS keeps **point-in-time recovery points**, so you can launch from a moment before the encryption.',
      'The latest state includes the encrypted data.',
      'The staging volumes also hold the current, encrypted data.',
      'Recovery points are under your control; there’s nothing for Support to roll back.',
    ],
    study: 'DRS recovery points, drills and failback.',
  },
  {
    id: 'q621', domain: 2, services: ['drs'],
    q: 'After a fire, a company recovered its on-premises servers into AWS with Elastic Disaster Recovery. The data centre is now repaired, and the company wants to move the servers back with their latest data. What should it do?',
    options: [
      'Use DRS failback to replicate the recovery instances back to the repaired servers.',
      'Rebuild the servers on premises from their original installation media.',
      'Use AWS Snowball Edge to ship the EC2 instances back to the data centre.',
      'Copy the EC2 instance types to the data centre using AWS DataSync.',
    ],
    answer: [0],
    why: [
      'DRS supports **failback**: it replicates the running recovery instances back to the source environment, then you cut back over.',
      'Rebuilding from installation media loses everything that changed since the disaster.',
      'Snowball moves data into AWS, not instances back out.',
      'Instance types aren’t files; DataSync can’t move running servers.',
    ],
    study: 'DRS lifecycle: replicate → drill → recover → fail back.',
  },

  /* -------------------------------------------------- Transfer Family -- */
  {
    id: 'q622', domain: 3, services: ['transfer', 's3'], compare: 'migration',
    q: 'Dozens of business partners upload order files every day with SFTP to a server the company manages on premises. The company wants the files to land in S3 and to stop running the SFTP server, without asking partners to change anything. What should it use?',
    options: [
      'AWS Transfer Family with an SFTP endpoint that stores files in S3.',
      'AWS DataSync agents installed at each partner’s site.',
      'S3 presigned URLs emailed to each partner every day.',
      'AWS Storage Gateway File Gateway at the company’s office.',
    ],
    answer: [0],
    why: [
      '**Transfer Family** provides a managed SFTP endpoint that writes straight to S3; partners keep the same protocol (and can keep the same host name).',
      'Partners would have to install and run agents, which changes their process.',
      'Partners would need to change from SFTP to HTTPS uploads.',
      'File Gateway serves on-premises apps over NFS/SMB; it isn’t an SFTP endpoint for partners.',
    ],
    study: 'Transfer Family protocols, endpoints and storage targets.',
  },
  {
    id: 'q623', domain: 1, services: ['transfer'],
    q: 'A company is moving its SFTP service to AWS Transfer Family. Employees must sign in with their existing Microsoft Active Directory accounts, and no separate passwords may be created. How should authentication be set up?',
    options: [
      'Connect Transfer Family to AWS Directory Service for Microsoft AD as its identity provider.',
      'Create a service-managed Transfer Family user with a new password for every employee.',
      'Give each employee an IAM user with an access key to sign in to the SFTP server.',
      'Share one SFTP key pair across all employees and rotate it every month.',
    ],
    answer: [0],
    why: [
      'Transfer Family can use **AWS Directory Service** (Managed Microsoft AD or AD Connector) so employees sign in with their AD credentials.',
      'This creates separate credentials, which is not allowed.',
      'IAM access keys are long-term credentials and aren’t how SFTP users sign in.',
      'Shared keys remove accountability and break least privilege.',
    ],
    study: 'Transfer Family identity providers: service managed, Directory Service, custom (Lambda / API Gateway).',
  },
  {
    id: 'q624', domain: 1, services: ['transfer'],
    q: 'Legacy machines on a factory network can only send files with plain FTP. The company wants the files in S3 through a managed service, but plain FTP must never be exposed to the internet. How should the endpoint be configured?',
    options: [
      'A Transfer Family FTP endpoint inside a VPC, reached over the company’s VPN.',
      'A public Transfer Family FTP endpoint restricted to the factory’s IP address.',
      'An S3 bucket with static website hosting that accepts FTP uploads.',
      'A CloudFront distribution that forwards FTP connections to S3.',
    ],
    answer: [0],
    why: [
      'Transfer Family only allows **plain FTP on VPC endpoints**, which can be reached privately over VPN or Direct Connect.',
      'Public endpoints can’t use plain FTP, because it isn’t encrypted.',
      'S3 doesn’t accept FTP uploads.',
      'CloudFront serves HTTP(S), not FTP.',
    ],
    study: 'Transfer Family endpoint types (public, VPC, VPC internet-facing) and which protocols each allows.',
  },

  /* ----------------------------------------------------------- VMware -- */
  {
    id: 'q625', domain: 3, services: ['vmware'],
    q: 'A company runs hundreds of VMs on VMware vSphere. It must leave its data centre within six months, its operations team wants to keep using the same VMware tools, and it doesn’t want to convert the VMs yet. What should it choose?',
    options: [
      'Run the VMs on VMware on AWS (VMware Cloud on AWS or Amazon EVS).',
      'Convert every VM to an AMI and run it on EC2 straight away.',
      'Rewrite the applications as Lambda functions before moving.',
      'Use AWS Storage Gateway to present the VMs as iSCSI volumes.',
    ],
    answer: [0],
    why: [
      '**VMware on AWS** runs vSphere workloads on AWS infrastructure with the same tools, so VMs move without conversion.',
      'This converts the VMs, which they want to avoid for now, and changes the team’s tooling.',
      'A rewrite can’t be done in six months for hundreds of VMs.',
      'Storage Gateway provides storage, not a place to run VMs.',
    ],
    study: 'VMware Cloud on AWS (Broadcom) and Amazon EVS; when to rehost to EC2 with MGN instead.',
  },
  {
    id: 'q626', domain: 4, services: ['mgn', 'vmware'], compare: 'migration',
    q: 'A company wants to stop paying for VMware licences altogether and run its vSphere VMs as standard EC2 instances, with minimal downtime and no application changes. What should it use?',
    options: [
      'AWS Application Migration Service to rehost the VMs onto EC2.',
      'VMware Cloud on AWS to run the VMs unchanged in AWS.',
      'AWS Elastic Disaster Recovery to keep the VMs in standby.',
      'Amazon WorkSpaces to replace each VM with a desktop.',
    ],
    answer: [0],
    why: [
      '**MGN** replicates the VMs and launches them as native EC2 instances, so VMware licences are no longer needed.',
      'This keeps VMware, and its licences, which is what they want to drop.',
      'DRS is for disaster recovery, not leaving VMware.',
      'WorkSpaces are virtual desktops, not servers.',
    ],
    study: 'VMware exit paths: keep VMware (VMware Cloud on AWS / EVS) or rehost to EC2 (MGN).',
  },

  /* ------------------------------------------------ Mixed, comparisons -- */
  {
    id: 'q627', domain: 3, services: ['kinesis'], compare: 'streaming',
    q: 'Web servers produce access logs continuously. The company only needs them stored in S3 as compressed Parquet files within a few minutes, for later queries with Athena, and wants no code or servers. What should it use?',
    options: [
      'Amazon Data Firehose with format conversion to Parquet.',
      'Amazon Kinesis Data Streams with consumers on EC2.',
      'Amazon MSK with a custom consumer that writes to S3.',
      'Amazon Managed Service for Apache Flink with a sink.',
    ],
    answer: [0],
    why: [
      '**Firehose** buffers, converts to Parquet, compresses and delivers to S3 with no code.',
      'Data Streams needs consumer code and servers to write files.',
      'MSK needs Kafka clients or connectors to manage.',
      'Flink is for real-time processing; it’s more than needed just to land data in S3.',
    ],
    study: 'Firehose features: buffering, Lambda transforms, Parquet/ORC conversion, destinations.',
  },
  {
    id: 'q628', domain: 4, services: ['kinesis', 'msk'], compare: 'streaming',
    q: 'A team is building a new real-time event pipeline on AWS with several consumers. It has no existing Kafka code or skills and wants the simplest, lowest-maintenance managed option. Which service should it choose?',
    options: [
      'Amazon Kinesis Data Streams in on-demand mode.',
      'Amazon MSK provisioned with three brokers.',
      'Apache Kafka on EC2 across three AZs.',
      'Amazon SQS standard queues, one per consumer.',
    ],
    answer: [0],
    why: [
      '**Kinesis Data Streams** is AWS-native, needs no Kafka knowledge, supports many consumers with replay, and on-demand mode removes capacity planning.',
      'MSK is the better choice when you need Kafka; here it adds brokers and Kafka concepts to learn.',
      'Self-managed Kafka is the highest-maintenance option.',
      'Separate queues per consumer mean duplicating every message, and SQS has no replay.',
    ],
    study: 'Choosing between Kinesis Data Streams and MSK.',
  },
  {
    id: 'q629', domain: 3, services: ['opensearch', 'kinesis'],
    q: 'A security team wants VPC Flow Logs and application logs from many accounts collected centrally and searchable within a minute or two in interactive dashboards. Which pipeline fits with the least operational effort?',
    options: [
      'Stream the logs through Amazon Data Firehose into Amazon OpenSearch Service.',
      'Copy the logs to an EC2 instance nightly and search them with grep.',
      'Load the logs into Amazon RDS every hour and query them with SQL.',
      'Store the logs in DynamoDB and use a Scan to search them.',
    ],
    answer: [0],
    why: [
      '**Firehose** delivers logs with no code, and **OpenSearch** indexes them for fast search and **Dashboards**.',
      'Nightly copies aren’t near real time, and grep on one server doesn’t scale.',
      'Relational databases aren’t built for high-volume log search.',
      'DynamoDB Scans are slow and costly, and there’s no text search.',
    ],
    study: 'Centralised logging: CloudWatch Logs / Firehose → OpenSearch (or S3 + Athena for cheaper, slower queries).',
  },
  {
    id: 'q630', domain: 4, services: ['drs', 'backup'], compare: 'dr',
    q: 'A company needs disaster recovery in AWS for 40 on-premises servers with an RTO of under an hour. Its current plan keeps a scaled-down copy of every server running in AWS all the time, which is expensive. What is the most cost-effective option that still meets the RTO?',
    options: [
      'AWS Elastic Disaster Recovery, launching recovery instances only during a disaster.',
      'Keep the scaled-down copies but buy Reserved Instances for all 40 of them.',
      'Back up the servers to S3 weekly and rebuild them by hand during a disaster.',
      'Run a full-size active/active copy of all 40 servers in a second Region.',
    ],
    answer: [0],
    why: [
      '**DRS** keeps only a low-cost staging area and launches recovery instances in minutes when needed, meeting the RTO without running servers all the time.',
      'Reserved Instances lower the price of servers that still run 24/7.',
      'Weekly backups and manual rebuilds miss both the RTO and a reasonable RPO.',
      'Active/active is the most expensive strategy.',
    ],
    study: 'DR strategies vs cost; where DRS fits (cheaper than warm standby, faster than backup and restore).',
  },
];
