import AWS from 'aws-sdk';
import { Instance, Domain } from '@/types';

export class AWSService {
  private ec2: AWS.EC2;
  private acm: AWS.ACM;
  private route53: AWS.Route53;
  private region: string;

  constructor(accessKeyId: string, secretAccessKey: string, region: string = 'us-east-1') {
    this.region = region;
    
    AWS.config.update({
      accessKeyId,
      secretAccessKey,
      region: this.region
    });

    this.ec2 = new AWS.EC2();
    this.acm = new AWS.ACM();
    this.route53 = new AWS.Route53();
  }

  async createInstance(instanceType: string = 't3.micro', keyName?: string): Promise<Instance> {
    try {
      const params: AWS.EC2.RunInstancesRequest = {
        ImageId: 'ami-0c02fb55956c7d316', // Amazon Linux 2 AMI
        MinCount: 1,
        MaxCount: 1,
        InstanceType: instanceType,
        KeyName: keyName,
        SecurityGroupIds: ['sg-0123456789abcdef0'], // Default security group
        TagSpecifications: [
          {
            ResourceType: 'instance',
            Tags: [
              {
                Key: 'Name',
                Value: `white-label-instance-${Date.now()}`
              },
              {
                Key: 'Purpose',
                Value: 'White Label Platform'
              }
            ]
          }
        ]
      };

      const result = await this.ec2.runInstances(params).promise();
      const instance = result.Instances?.[0];

      if (!instance?.InstanceId) {
        throw new Error('Failed to create instance');
      }

      // Wait for instance to be running
      await this.ec2.waitFor('instanceRunning', { InstanceIds: [instance.InstanceId] }).promise();

      // Get instance details
      const instanceDetails = await this.ec2.describeInstances({
        InstanceIds: [instance.InstanceId]
      }).promise();

      const instanceData = instanceDetails.Reservations?.[0]?.Instances?.[0];

      return {
        instanceId: instance.InstanceId,
        publicIp: instanceData?.PublicIpAddress || '',
        privateIp: instanceData?.PrivateIpAddress || '',
        instanceType: instanceData?.InstanceType || instanceType,
        status: 'running',
        region: this.region
      } as Instance;
    } catch (error) {
      throw new Error(`Failed to create instance: ${error}`);
    }
  }

  async getInstanceStatus(instanceId: string): Promise<string> {
    try {
      const result = await this.ec2.describeInstances({
        InstanceIds: [instanceId]
      }).promise();

      const instance = result.Reservations?.[0]?.Instances?.[0];
      return instance?.State?.Name || 'unknown';
    } catch (error) {
      throw new Error(`Failed to get instance status: ${error}`);
    }
  }

  async terminateInstance(instanceId: string): Promise<void> {
    try {
      await this.ec2.terminateInstances({
        InstanceIds: [instanceId]
      }).promise();
    } catch (error) {
      throw new Error(`Failed to terminate instance: ${error}`);
    }
  }

  async requestSSLCertificate(domainName: string, subdomains: string[] = []): Promise<string> {
    try {
      const subjectAlternativeNames = [domainName, ...subdomains.map(sub => `${sub}.${domainName}`)];
      
      const params: AWS.ACM.RequestCertificateRequest = {
        DomainName: domainName,
        SubjectAlternativeNames: subjectAlternativeNames,
        ValidationMethod: 'DNS'
      };

      const result = await this.acm.requestCertificate(params).promise();
      return result.CertificateArn || '';
    } catch (error) {
      throw new Error(`Failed to request SSL certificate: ${error}`);
    }
  }

  async getCertificateStatus(certificateArn: string): Promise<string> {
    try {
      const result = await this.acm.describeCertificate({
        CertificateArn: certificateArn
      }).promise();

      return result.Certificate?.Status || 'PENDING_VALIDATION';
    } catch (error) {
      throw new Error(`Failed to get certificate status: ${error}`);
    }
  }

  async createDNSRecord(domainName: string, instanceIp: string, recordType: string = 'A'): Promise<void> {
    try {
      // This is a simplified version. In a real implementation, you would:
      // 1. Get the hosted zone ID for the domain
      // 2. Create the appropriate DNS record
      
      const params: AWS.Route53.ChangeResourceRecordSetsRequest = {
        HostedZoneId: 'Z1234567890ABC', // This would be the actual hosted zone ID
        ChangeBatch: {
          Changes: [
            {
              Action: 'UPSERT',
              ResourceRecordSet: {
                Name: domainName,
                Type: recordType,
                TTL: 300,
                ResourceRecords: [
                  {
                    Value: instanceIp
                  }
                ]
              }
            }
          ]
        }
      };

      await this.route53.changeResourceRecordSets(params).promise();
    } catch (error) {
      throw new Error(`Failed to create DNS record: ${error}`);
    }
  }

  async createSubdomainRecord(subdomain: string, domainName: string, instanceIp: string): Promise<void> {
    const fullDomain = `${subdomain}.${domainName}`;
    await this.createDNSRecord(fullDomain, instanceIp);
  }

  async getInstanceDetails(instanceId: string): Promise<Instance> {
    try {
      const result = await this.ec2.describeInstances({
        InstanceIds: [instanceId]
      }).promise();

      const instance = result.Reservations?.[0]?.Instances?.[0];

      if (!instance) {
        throw new Error('Instance not found');
      }

      return {
        instanceId: instance.InstanceId || '',
        publicIp: instance.PublicIpAddress || '',
        privateIp: instance.PrivateIpAddress || '',
        instanceType: instance.InstanceType || '',
        status: instance.State?.Name || 'unknown',
        region: this.region
      } as Instance;
    } catch (error) {
      throw new Error(`Failed to get instance details: ${error}`);
    }
  }
} 