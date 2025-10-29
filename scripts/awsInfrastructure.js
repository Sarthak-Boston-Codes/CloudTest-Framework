// scripts/awsInfrastructure.js - AWS EC2 infrastructure management
const AWS = require('aws-sdk');
const logger = require('../utils/logger');
const config = require('../config/testConfig');

class AWSInfrastructure {
  constructor() {
    // Configure AWS
    AWS.config.update({
      region: config.aws.region,
      accessKeyId: config.aws.accessKeyId,
      secretAccessKey: config.aws.secretAccessKey
    });

    this.ec2 = new AWS.EC2();
    this.instances = [];
  }

  // Check AWS credentials
  async checkCredentials() {
    try {
      const sts = new AWS.STS();
      const identity = await sts.getCallerIdentity().promise();
      logger.info(`AWS Account: ${identity.Account}`);
      logger.info(`AWS User: ${identity.Arn}`);
      return true;
    } catch (error) {
      logger.error(`AWS credentials invalid: ${error.message}`);
      return false;
    }
  }

  // Create security group for Selenium Grid
  async createSecurityGroup() {
    try {
      logger.info('Creating security group for Selenium Grid...');

      const params = {
        GroupName: config.aws.ec2.securityGroup,
        Description: 'Security group for Selenium Grid nodes',
        VpcId: await this.getDefaultVpcId()
      };

      const result = await this.ec2.createSecurityGroup(params).promise();
      const groupId = result.GroupId;

      logger.info(`Security group created: ${groupId}`);

      // Add inbound rules
      await this.addSecurityGroupRules(groupId);

      return groupId;
    } catch (error) {
      if (error.code === 'InvalidGroup.Duplicate') {
        logger.info('Security group already exists');
        return await this.getSecurityGroupId();
      }
      logger.error(`Failed to create security group: ${error.message}`);
      throw error;
    }
  }

  // Get default VPC ID
  async getDefaultVpcId() {
    try {
      const vpcs = await this.ec2.describeVpcs({
        Filters: [{ Name: 'isDefault', Values: ['true'] }]
      }).promise();

      if (vpcs.Vpcs.length > 0) {
        return vpcs.Vpcs[0].VpcId;
      }
      throw new Error('No default VPC found');
    } catch (error) {
      logger.error(`Failed to get VPC: ${error.message}`);
      throw error;
    }
  }

  // Get security group ID
  async getSecurityGroupId() {
    try {
      const groups = await this.ec2.describeSecurityGroups({
        GroupNames: [config.aws.ec2.securityGroup]
      }).promise();

      if (groups.SecurityGroups.length > 0) {
        return groups.SecurityGroups[0].GroupId;
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  // Add security group rules
  async addSecurityGroupRules(groupId) {
    try {
      const params = {
        GroupId: groupId,
        IpPermissions: [
          {
            IpProtocol: 'tcp',
            FromPort: 4444,
            ToPort: 4444,
            IpRanges: [{ CidrIp: '0.0.0.0/0', Description: 'Selenium Hub' }]
          },
          {
            IpProtocol: 'tcp',
            FromPort: 5555,
            ToPort: 5555,
            IpRanges: [{ CidrIp: '0.0.0.0/0', Description: 'Selenium Node' }]
          },
          {
            IpProtocol: 'tcp',
            FromPort: 22,
            ToPort: 22,
            IpRanges: [{ CidrIp: '0.0.0.0/0', Description: 'SSH' }]
          }
        ]
      };

      await this.ec2.authorizeSecurityGroupIngress(params).promise();
      logger.info('Security group rules added');
    } catch (error) {
      if (error.code !== 'InvalidPermission.Duplicate') {
        logger.error(`Failed to add security group rules: ${error.message}`);
      }
    }
  }

  // Launch EC2 instances for Selenium Grid
  async launchEC2Instances(count = 2) {
    try {
      logger.info(`Launching ${count} EC2 instances for Selenium Grid...`);

      const securityGroupId = await this.getSecurityGroupId() || 
                              await this.createSecurityGroup();

      const userData = this.getSeleniumNodeUserData();

      const params = {
        ImageId: config.aws.ec2.amiId,
        InstanceType: config.aws.ec2.instanceType,
        MinCount: count,
        MaxCount: count,
        KeyName: config.aws.ec2.keyName,
        SecurityGroupIds: [securityGroupId],
        UserData: Buffer.from(userData).toString('base64'),
        TagSpecifications: [
          {
            ResourceType: 'instance',
            Tags: [
              { Key: 'Name', Value: 'Selenium-Grid-Node' },
              { Key: 'Project', Value: 'CloudTest-Framework' }
            ]
          }
        ]
      };

      const result = await this.ec2.runInstances(params).promise();
      this.instances = result.Instances.map(i => i.InstanceId);

      logger.info(`Launched instances: ${this.instances.join(', ')}`);

      // Wait for instances to be running
      await this.waitForInstances(this.instances);

      return this.instances;
    } catch (error) {
      logger.error(`Failed to launch EC2 instances: ${error.message}`);
      throw error;
    }
  }

  // Get user data script for Selenium node
  getSeleniumNodeUserData() {
    return `#!/bin/bash
# Install Docker
apt-get update
apt-get install -y docker.io
systemctl start docker
systemctl enable docker

# Pull Selenium node image
docker pull selenium/node-chrome:4.15.0

# Run Selenium node
docker run -d --name selenium-node \
  -p 5555:5555 \
  -e SE_EVENT_BUS_HOST=<SELENIUM_HUB_IP> \
  -e SE_EVENT_BUS_PUBLISH_PORT=4442 \
  -e SE_EVENT_BUS_SUBSCRIBE_PORT=4443 \
  selenium/node-chrome:4.15.0
`;
  }

  // Wait for instances to be running
  async waitForInstances(instanceIds) {
    try {
      logger.info('Waiting for instances to be running...');

      await this.ec2.waitFor('instanceRunning', {
        InstanceIds: instanceIds
      }).promise();

      logger.info('All instances are running');

      // Get instance details
      const details = await this.getInstanceDetails(instanceIds);
      details.forEach(instance => {
        logger.info(`Instance ${instance.InstanceId}: ${instance.PublicIpAddress}`);
      });

      return details;
    } catch (error) {
      logger.error(`Error waiting for instances: ${error.message}`);
      throw error;
    }
  }

  // Get instance details
  async getInstanceDetails(instanceIds) {
    try {
      const result = await this.ec2.describeInstances({
        InstanceIds: instanceIds
      }).promise();

      const instances = [];
      result.Reservations.forEach(reservation => {
        reservation.Instances.forEach(instance => {
          instances.push({
            InstanceId: instance.InstanceId,
            InstanceType: instance.InstanceType,
            State: instance.State.Name,
            PublicIpAddress: instance.PublicIpAddress,
            PrivateIpAddress: instance.PrivateIpAddress,
            LaunchTime: instance.LaunchTime
          });
        });
      });

      return instances;
    } catch (error) {
      logger.error(`Failed to get instance details: ${error.message}`);
      throw error;
    }
  }

  // Terminate EC2 instances
  async terminateInstances(instanceIds) {
    try {
      logger.info(`Terminating instances: ${instanceIds.join(', ')}`);

      await this.ec2.terminateInstances({
        InstanceIds: instanceIds
      }).promise();

      logger.info('Instances terminated successfully');
    } catch (error) {
      logger.error(`Failed to terminate instances: ${error.message}`);
      throw error;
    }
  }

  // List all CloudTest instances
  async listInstances() {
    try {
      const result = await this.ec2.describeInstances({
        Filters: [
          { Name: 'tag:Project', Values: ['CloudTest-Framework'] },
          { Name: 'instance-state-name', Values: ['running', 'pending'] }
        ]
      }).promise();

      const instances = [];
      result.Reservations.forEach(reservation => {
        reservation.Instances.forEach(instance => {
          instances.push({
            InstanceId: instance.InstanceId,
            State: instance.State.Name,
            PublicIp: instance.PublicIpAddress,
            LaunchTime: instance.LaunchTime
          });
        });
      });

      return instances;
    } catch (error) {
      logger.error(`Failed to list instances: ${error.message}`);
      throw error;
    }
  }

  // Get infrastructure status
  async getInfrastructureStatus() {
    try {
      logger.info('----------- AWS INFRASTRUCTURE STATUS -----------');

      const hasCredentials = await this.checkCredentials();
      if (!hasCredentials) {
        logger.warn('AWS credentials not configured');
        return;
      }

      const instances = await this.listInstances();
      logger.info(`Running instances: ${instances.length}`);

      instances.forEach(instance => {
        logger.info(`  - ${instance.InstanceId}: ${instance.State} (${instance.PublicIp})`);
      });

      logger.info('-------------------------------------------------');
    } catch (error) {
      logger.error(`Failed to get infrastructure status: ${error.message}`);
    }
  }
}

module.exports = new AWSInfrastructure();