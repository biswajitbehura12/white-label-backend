import { exec } from 'child_process';
import { promisify } from 'util';
import { Deployment, Environment } from '@/types';
import fs from 'fs-extra';
import path from 'path';

const execAsync = promisify(exec);

export class DeploymentService {
  private instanceIp: string;
  private sshKeyPath: string;
  private baseDir: string;

  constructor(instanceIp: string, sshKeyPath: string, baseDir: string = '/var/www') {
    this.instanceIp = instanceIp;
    this.sshKeyPath = sshKeyPath;
    this.baseDir = baseDir;
  }

  async deployRepository(
    repoUrl: string,
    repoName: string,
    branch: string = 'main',
    environmentVariables: Record<string, string> = {}
  ): Promise<Deployment> {
    try {
      // Step 1: Clone or pull repository
      await this.setupRepository(repoUrl, repoName, branch);

      // Step 2: Install dependencies
      await this.installDependencies(repoName);

      // Step 3: Setup environment variables
      await this.setupEnvironment(repoName, environmentVariables);

      // Step 4: Build application
      await this.buildApplication(repoName);

      // Step 5: Setup PM2 process
      await this.setupPM2Process(repoName);

      // Step 6: Setup Nginx configuration
      await this.setupNginxConfig(repoName);

      // Step 7: Restart services
      await this.restartServices();

      return {
        repoName,
        branch,
        commitHash: await this.getCommitHash(repoName),
        status: 'success',
        logs: ['Deployment completed successfully']
      } as Deployment;
    } catch (error) {
      return {
        repoName,
        branch,
        commitHash: '',
        status: 'failed',
        logs: [`Deployment failed: ${error}`]
      } as Deployment;
    }
  }

  private async setupRepository(repoUrl: string, repoName: string, branch: string): Promise<void> {
    const repoPath = path.join(this.baseDir, repoName);
    
    // Check if repository exists
    const checkCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "test -d ${repoPath}"`;
    
    try {
      await execAsync(checkCommand);
      // Repository exists, pull latest changes
      const pullCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "cd ${repoPath} && git fetch origin && git checkout ${branch} && git pull origin ${branch}"`;
      await execAsync(pullCommand);
    } catch {
      // Repository doesn't exist, clone it
      const cloneCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "cd ${this.baseDir} && git clone -b ${branch} ${repoUrl} ${repoName}"`;
      await execAsync(cloneCommand);
    }
  }

  private async installDependencies(repoName: string): Promise<void> {
    const repoPath = path.join(this.baseDir, repoName);
    
    // Check if package.json exists
    const checkPackageCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "test -f ${repoPath}/package.json"`;
    
    try {
      await execAsync(checkPackageCommand);
      // Install Node.js dependencies
      const installCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "cd ${repoPath} && npm install --production"`;
      await execAsync(installCommand);
    } catch {
      // No package.json, skip npm install
      console.log(`No package.json found in ${repoName}, skipping npm install`);
    }
  }

  private async setupEnvironment(repoName: string, environmentVariables: Record<string, string>): Promise<void> {
    const repoPath = path.join(this.baseDir, repoName);
    const envPath = path.join(repoPath, '.env');
    
    // Create environment file
    const envContent = Object.entries(environmentVariables)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
    
    const createEnvCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "echo '${envContent}' > ${envPath}"`;
    await execAsync(createEnvCommand);
  }

  private async buildApplication(repoName: string): Promise<void> {
    const repoPath = path.join(this.baseDir, repoName);
    
    // Check if build script exists
    const checkBuildCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "test -f ${repoPath}/package.json && grep -q '\"build\"' ${repoPath}/package.json"`;
    
    try {
      await execAsync(checkBuildCommand);
      // Run build script
      const buildCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "cd ${repoPath} && npm run build"`;
      await execAsync(buildCommand);
    } catch {
      // No build script, skip build
      console.log(`No build script found in ${repoName}, skipping build`);
    }
  }

  private async setupPM2Process(repoName: string): Promise<void> {
    const repoPath = path.join(this.baseDir, repoName);
    
    // Create PM2 ecosystem file
    const ecosystemContent = `
module.exports = {
  apps: [{
    name: '${repoName}',
    script: 'npm',
    args: 'start',
    cwd: '${repoPath}',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    }
  }]
};
    `.trim();
    
    const ecosystemPath = path.join(repoPath, 'ecosystem.config.js');
    const createEcosystemCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "echo '${ecosystemContent}' > ${ecosystemPath}"`;
    await execAsync(createEcosystemCommand);
    
    // Start or restart PM2 process
    const pm2Command = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "cd ${repoPath} && pm2 delete ${repoName} 2>/dev/null || true && pm2 start ecosystem.config.js"`;
    await execAsync(pm2Command);
  }

  private async setupNginxConfig(repoName: string): Promise<void> {
    const nginxConfig = `
server {
    listen 80;
    server_name ${repoName}.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
    `.trim();
    
    const nginxConfigPath = `/etc/nginx/sites-available/${repoName}`;
    const createNginxCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "echo '${nginxConfig}' | sudo tee ${nginxConfigPath}"`;
    await execAsync(createNginxCommand);
    
    // Enable site
    const enableSiteCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "sudo ln -sf ${nginxConfigPath} /etc/nginx/sites-enabled/"`;
    await execAsync(enableSiteCommand);
  }

  private async restartServices(): Promise<void> {
    const restartCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "sudo systemctl reload nginx && pm2 save"`;
    await execAsync(restartCommand);
  }

  private async getCommitHash(repoName: string): Promise<string> {
    const repoPath = path.join(this.baseDir, repoName);
    const commitCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "cd ${repoPath} && git rev-parse HEAD"`;
    
    try {
      const { stdout } = await execAsync(commitCommand);
      return stdout.trim();
    } catch {
      return '';
    }
  }

  async deployMultipleRepositories(
    repositories: Array<{
      repoUrl: string;
      repoName: string;
      branch?: string;
      environmentVariables?: Record<string, string>;
    }>
  ): Promise<Deployment[]> {
    const deployments: Deployment[] = [];
    
    for (const repo of repositories) {
      const deployment = await this.deployRepository(
        repo.repoUrl,
        repo.repoName,
        repo.branch || 'main',
        repo.environmentVariables || {}
      );
      deployments.push(deployment);
    }
    
    return deployments;
  }

  async rollbackDeployment(repoName: string, commitHash: string): Promise<void> {
    const repoPath = path.join(this.baseDir, repoName);
    
    const rollbackCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "cd ${repoPath} && git checkout ${commitHash} && npm install --production && pm2 restart ${repoName}"`;
    await execAsync(rollbackCommand);
  }

  async getDeploymentStatus(repoName: string): Promise<string> {
    const statusCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "pm2 status ${repoName} --no-daemon"`;
    
    try {
      const { stdout } = await execAsync(statusCommand);
      if (stdout.includes('online')) {
        return 'running';
      } else if (stdout.includes('stopped')) {
        return 'stopped';
      } else {
        return 'error';
      }
    } catch {
      return 'not_found';
    }
  }

  async getApplicationLogs(repoName: string, lines: number = 100): Promise<string[]> {
    const logsCommand = `ssh -i ${this.sshKeyPath} -o StrictHostKeyChecking=no ec2-user@${this.instanceIp} "pm2 logs ${repoName} --lines ${lines} --nostream"`;
    
    try {
      const { stdout } = await execAsync(logsCommand);
      return stdout.split('\n').filter(line => line.trim());
    } catch {
      return [];
    }
  }
} 