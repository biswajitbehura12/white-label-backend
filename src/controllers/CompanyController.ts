import { Request, Response } from 'express';
import { CompanyModel } from '@/models/Company';
import { CompanyKYCModel } from '@/models/CompanyKYC';
import { CompanyCredentialsModel } from '@/models/CompanyCredentials';
import { InstanceModel } from '@/models/Instance';
import { DomainModel } from '@/models/Domain';
import { MongoDBSetupModel } from '@/models/MongoDBSetup';
import { EnvironmentModel } from '@/models/Environment';
import { DeploymentModel } from '@/models/Deployment';
import { AWSService } from '@/services/AWSService';
import { MongoDBService } from '@/services/MongoDBService';
import { DeploymentService } from '@/services/DeploymentService';
import { ApiResponse } from '@/types';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export class CompanyController {
  // Company Registration
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, phone, password } = req.body;

      // Check if company already exists
      const existingCompany = await CompanyModel.findOne({ email });
      if (existingCompany) {
        res.status(400).json({
          success: false,
          message: 'Company with this email already exists'
        } as ApiResponse);
        return;
      }

      // Create new company
      const company = new CompanyModel({
        name,
        email,
        phone,
        password
      });

      await company.save();

      // Generate JWT token
      const token = jwt.sign(
        { companyId: company._id, email: company.email },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
      );

      res.status(201).json({
        success: true,
        message: 'Company registered successfully',
        data: {
          company: {
            id: company._id,
            name: company.name,
            email: company.email,
            phone: company.phone,
            status: company.status
          },
          token
        }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to register company',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Company Login
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      // Find company by email
      const company = await CompanyModel.findOne({ email }).select('+password');
      if (!company) {
        res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        } as ApiResponse);
        return;
      }

      // Check password
      const isPasswordValid = await company.comparePassword(password);
      if (!isPasswordValid) {
        res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        } as ApiResponse);
        return;
      }

      // Generate JWT token
      const token = jwt.sign(
        { companyId: company._id, email: company.email },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
      );

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          company: {
            id: company._id,
            name: company.name,
            email: company.email,
            phone: company.phone,
            status: company.status
          },
          token
        }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to login',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Add Company KYC
  static async addKYC(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;
      const kycData = req.body;

      // Check if KYC already exists
      const existingKYC = await CompanyKYCModel.findOne({ companyId });
      if (existingKYC) {
        res.status(400).json({
          success: false,
          message: 'KYC already exists for this company'
        } as ApiResponse);
        return;
      }

      // Create KYC
      const kyc = new CompanyKYCModel({
        companyId,
        ...kycData
      });

      await kyc.save();

      res.status(201).json({
        success: true,
        message: 'KYC added successfully',
        data: { kyc }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to add KYC',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Add Company Credentials
  static async addCredentials(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;
      const credentialsData = req.body;

      // Check if credentials already exist
      const existingCredentials = await CompanyCredentialsModel.findOne({ companyId });
      if (existingCredentials) {
        res.status(400).json({
          success: false,
          message: 'Credentials already exist for this company'
        } as ApiResponse);
        return;
      }

      // Create credentials
      const credentials = new CompanyCredentialsModel({
        companyId,
        ...credentialsData
      });

      await credentials.save();

      res.status(201).json({
        success: true,
        message: 'Credentials added successfully',
        data: { credentials }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to add credentials',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Create AWS Instance
  static async createInstance(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;
      const { instanceType = 't3.micro' } = req.body;

      // Get company credentials
      const credentials = await CompanyCredentialsModel.findOne({ companyId });
      if (!credentials) {
        res.status(400).json({
          success: false,
          message: 'Company credentials not found. Please add credentials first.'
        } as ApiResponse);
        return;
      }

      // Initialize AWS service
      const awsService = new AWSService(
        credentials.aws.accessKeyId,
        credentials.aws.secretAccessKey,
        credentials.aws.region
      );

      // Create instance
      const instanceData = await awsService.createInstance(instanceType);

      // Save instance to database
      const instance = new InstanceModel({
        companyId,
        ...instanceData
      });

      await instance.save();

      res.status(201).json({
        success: true,
        message: 'Instance created successfully',
        data: { instance }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to create instance',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Setup Domain and SSL
  static async setupDomain(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;
      const { domainName, subdomains = [], instanceId } = req.body;

      // Get company credentials and instance
      const credentials = await CompanyCredentialsModel.findOne({ companyId });
      const instance = await InstanceModel.findOne({ companyId, instanceId });

      if (!credentials || !instance) {
        res.status(400).json({
          success: false,
          message: 'Credentials or instance not found'
        } as ApiResponse);
        return;
      }

      // Initialize AWS service
      const awsService = new AWSService(
        credentials.aws.accessKeyId,
        credentials.aws.secretAccessKey,
        credentials.aws.region
      );

      // Request SSL certificate
      const certificateArn = await awsService.requestSSLCertificate(domainName, subdomains);

      // Create DNS records
      await awsService.createDNSRecord(domainName, instance.publicIp);
      for (const subdomain of subdomains) {
        await awsService.createSubdomainRecord(subdomain, domainName, instance.publicIp);
      }

      // Save domain to database
      const domain = new DomainModel({
        companyId,
        instanceId,
        domainName,
        subdomains,
        sslCertificate: {
          certificateArn,
          status: 'pending'
        }
      });

      await domain.save();

      res.status(201).json({
        success: true,
        message: 'Domain setup initiated successfully',
        data: { domain }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to setup domain',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Setup MongoDB
  static async setupMongoDB(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;
      const { instanceId, sshKeyPath } = req.body;

      // Get instance
      const instance = await InstanceModel.findOne({ companyId, instanceId });
      if (!instance) {
        res.status(400).json({
          success: false,
          message: 'Instance not found'
        } as ApiResponse);
        return;
      }

      // Initialize MongoDB service
      const mongoDBService = new MongoDBService(instance.publicIp, sshKeyPath);

      // Setup MongoDB
      const mongoDBSetup = await mongoDBService.setupMongoDBCommunity();

      // Save to database
      const mongoDB = new MongoDBSetupModel({
        companyId,
        instanceId,
        ...mongoDBSetup
      });

      await mongoDB.save();

      res.status(201).json({
        success: true,
        message: 'MongoDB setup completed successfully',
        data: { mongoDB }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to setup MongoDB',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Deploy Applications
  static async deployApplications(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;
      const { instanceId, repositories, sshKeyPath } = req.body;

      // Get instance and MongoDB setup
      const instance = await InstanceModel.findOne({ companyId, instanceId });
      const mongoDB = await MongoDBSetupModel.findOne({ companyId, instanceId });

      if (!instance || !mongoDB) {
        res.status(400).json({
          success: false,
          message: 'Instance or MongoDB setup not found'
        } as ApiResponse);
        return;
      }

      // Initialize deployment service
      const deploymentService = new DeploymentService(instance.publicIp, sshKeyPath);

      // Create environment variables for each repository
      const deployments = [];
      for (const repo of repositories) {
        const envVars = {
          NODE_ENV: 'production',
          MONGODB_URI: mongoDB.connectionString,
          PORT: '3000',
          ...repo.environmentVariables
        };

        // Save environment
        const environment = new EnvironmentModel({
          companyId,
          instanceId,
          repoName: repo.repoName,
          environmentVariables: envVars
        });
        await environment.save();

        // Deploy repository
        const deployment = await deploymentService.deployRepository(
          repo.repoUrl,
          repo.repoName,
          repo.branch || 'main',
          envVars
        );

        // Save deployment
        const deploymentRecord = new DeploymentModel({
          companyId,
          instanceId,
          ...deployment
        });
        await deploymentRecord.save();

        deployments.push(deploymentRecord);
      }

      res.status(200).json({
        success: true,
        message: 'Applications deployed successfully',
        data: { deployments }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to deploy applications',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Get Company Dashboard
  static async getDashboard(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;

      // Get all company data
      const [company, kyc, credentials, instances, domains, mongoDB, environments, deployments] = await Promise.all([
        CompanyModel.findById(companyId),
        CompanyKYCModel.findOne({ companyId }),
        CompanyCredentialsModel.findOne({ companyId }),
        InstanceModel.find({ companyId }),
        DomainModel.find({ companyId }),
        MongoDBSetupModel.find({ companyId }),
        EnvironmentModel.find({ companyId }),
        DeploymentModel.find({ companyId }).sort({ createdAt: -1 }).limit(10)
      ]);

      res.status(200).json({
        success: true,
        message: 'Dashboard data retrieved successfully',
        data: {
          company,
          kyc,
          credentials,
          instances,
          domains,
          mongoDB,
          environments,
          recentDeployments: deployments
        }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to get dashboard data',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }

  // Get Instance Status
  static async getInstanceStatus(req: Request, res: Response): Promise<void> {
    try {
      const companyId = (req as any).user.companyId;
      const { instanceId } = req.params;

      const instance = await InstanceModel.findOne({ companyId, instanceId });
      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instance not found'
        } as ApiResponse);
        return;
      }

      // Get credentials
      const credentials = await CompanyCredentialsModel.findOne({ companyId });
      if (!credentials) {
        res.status(400).json({
          success: false,
          message: 'Credentials not found'
        } as ApiResponse);
        return;
      }

      // Get real-time status from AWS
      const awsService = new AWSService(
        credentials.aws.accessKeyId,
        credentials.aws.secretAccessKey,
        credentials.aws.region
      );

      const status = await awsService.getInstanceStatus(instanceId);

      res.status(200).json({
        success: true,
        message: 'Instance status retrieved successfully',
        data: { status, instance }
      } as ApiResponse);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to get instance status',
        error: error instanceof Error ? error.message : 'Unknown error'
      } as ApiResponse);
    }
  }
} 