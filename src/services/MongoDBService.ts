import { exec } from 'child_process';
import { promisify } from 'util';
import { MongoDBSetup } from '@/types';

const execAsync = promisify(exec);

export class MongoDBService {
  private instanceIp: string;
  private sshKeyPath: string;

  constructor(instanceIp: string, sshKeyPath: string) {
    this.instanceIp = instanceIp;
    this.sshKeyPath = sshKeyPath;
  }

  async setupMongoDBCommunity(): Promise<MongoDBSetup> {
    try {
      // Step 1: Install MongoDB Community Edition
      await this.installMongoDB();

      // Step 2: Configure MongoDB
      await this.configureMongoDB();

      // Step 3: Create admin user
      const adminUser = await this.createAdminUser();

      // Step 4: Setup replica set
      const replicaSet = await this.setupReplicaSet();

      // Step 5: Generate connection string
      const connectionString = this.generateConnectionString(adminUser, replicaSet);

      return {
        connectionString,
        databaseName: 'whitelabel',
        adminUser,
        replicaSet,
        status: 'active'
      } as MongoDBSetup;
    } catch (error) {
      throw new Error(`Failed to setup MongoDB: ${error}`);
    }
  }

  private async installMongoDB(): Promise<void> {
    const commands = [
      // Update system packages
      'sudo yum update -y',
      
      // Install MongoDB repository
      'sudo tee /etc/yum.repos.d/mongodb-org-6.0.repo << EOF\n[mongodb-org-6.0]\nname=MongoDB Repository\nbaseurl=https://repo.mongodb.org/yum/amazon/2/mongodb-org/6.0/x86_64/\ngpgcheck=1\nenabled=1\ngpgkey=https://www.mongodb.org/static/pgp/server-6.0.asc\nEOF',
      
      // Install MongoDB
      'sudo yum install -y mongodb-org',
      
      // Start MongoDB service
      'sudo systemctl start mongod',
      'sudo systemctl enable mongod'
    ];

    for (const command of commands) {
      await this.executeSSHCommand(command);
    }
  }

  private async configureMongoDB(): Promise<void> {
    const configCommands = [
      // Create MongoDB configuration
      'sudo tee /etc/mongod.conf << EOF\nsystemLog:\n  destination: file\n  path: /var/log/mongodb/mongod.log\n  logAppend: true\nstorage:\n  dbPath: /var/lib/mongo\n  journal:\n    enabled: true\nprocessManagement:\n  timeZoneInfo: /usr/share/zoneinfo\nnet:\n  port: 27017\n  bindIp: 0.0.0.0\nsecurity:\n  authorization: enabled\nreplication:\n  replSetName: rs0\nEOF',
      
      // Restart MongoDB with new configuration
      'sudo systemctl restart mongod'
    ];

    for (const command of configCommands) {
      await this.executeSSHCommand(command);
    }
  }

  private async createAdminUser(): Promise<{ username: string; password: string }> {
    const username = 'admin';
    const password = this.generatePassword();

    const createUserCommand = `
      mongo --eval "
        use admin;
        db.createUser({
          user: '${username}',
          pwd: '${password}',
          roles: [
            { role: 'userAdminAnyDatabase', db: 'admin' },
            { role: 'readWriteAnyDatabase', db: 'admin' },
            { role: 'dbAdminAnyDatabase', db: 'admin' },
            { role: 'clusterAdmin', db: 'admin' }
          ]
        });
      "
    `;

    await this.executeSSHCommand(createUserCommand);

    return { username, password };
  }

  private async setupReplicaSet(): Promise<{ name: string; members: string[] }> {
    const replicaSetName = 'rs0';
    const members = [`${this.instanceIp}:27017`];

    const initReplicaSetCommand = `
      mongo --eval "
        rs.initiate({
          _id: '${replicaSetName}',
          members: [
            { _id: 0, host: '${this.instanceIp}:27017' }
          ]
        });
      "
    `;

    await this.executeSSHCommand(initReplicaSetCommand);

    return {
      name: replicaSetName,
      members
    };
  }

  private generateConnectionString(adminUser: { username: string; password: string }, replicaSet: { name: string; members: string[] }): string {
    const { username, password } = adminUser;
    const members = replicaSet.members.join(',');
    
    return `mongodb://${username}:${password}@${members}/${replicaSet.name}?authSource=admin&replicaSet=${replicaSet.name}`;
  }

  private generatePassword(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 16; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  private async executeSSHCommand(command: string): Promise<{ stdout: string; stderr: string }> {
    const sshCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "${command}"`;
    
    try {
      const { stdout, stderr } = await execAsync(sshCommand);
      if (stderr && !stderr.includes('Warning')) {
        throw new Error(`SSH command failed: ${stderr}`);
      }
      return { stdout, stderr };
    } catch (error) {
      throw new Error(`Failed to execute SSH command: ${error}`);
    }
  }

  async whitelistIP(ipAddress: string): Promise<void> {
    const whitelistCommand = `
      sudo ufw allow from ${ipAddress} to any port 27017
    `;
    
    await this.executeSSHCommand(whitelistCommand);
  }

  async getMongoDBStatus(): Promise<string> {
    try {
      const { stdout } = await this.executeSSHCommand('sudo systemctl is-active mongod');
      return stdout.trim();
    } catch (error) {
      return 'inactive';
    }
  }

  async backupDatabase(databaseName: string, backupPath: string): Promise<void> {
    const backupCommand = `
      mongodump --host ${this.instanceIp}:27017 --db ${databaseName} --out ${backupPath}
    `;
    
    await this.executeSSHCommand(backupCommand);
  }

  async restoreDatabase(databaseName: string, backupPath: string): Promise<void> {
    const restoreCommand = `
      mongorestore --host ${this.instanceIp}:27017 --db ${databaseName} ${backupPath}/${databaseName}
    `;
    
    await this.executeSSHCommand(restoreCommand);
  }
} 