import { Router } from 'express';
import { CompanyController } from '@/controllers/CompanyController';
import { authenticateToken } from '@/middleware/auth';
import { validateRequest } from '@/middleware/validation';
import {
  companyRegistrationSchema,
  companyLoginSchema,
  kycSchema,
  credentialsSchema,
  instanceSchema,
  domainSchema,
  mongoDBSchema,
  deploymentSchema
} from '@/middleware/validation';

const router = Router();

// Public routes
router.post('/register', validateRequest(companyRegistrationSchema), CompanyController.register);
router.post('/login', validateRequest(companyLoginSchema), CompanyController.login);

// Protected routes
router.use(authenticateToken);

// KYC Management
router.post('/kyc', validateRequest(kycSchema), CompanyController.addKYC);

// Credentials Management
router.post('/credentials', validateRequest(credentialsSchema), CompanyController.addCredentials);

// Instance Management
router.post('/instances', validateRequest(instanceSchema), CompanyController.createInstance);
router.get('/instances/:instanceId/status', CompanyController.getInstanceStatus);

// Domain and SSL Management
router.post('/domains', validateRequest(domainSchema), CompanyController.setupDomain);

// MongoDB Setup
router.post('/mongodb', validateRequest(mongoDBSchema), CompanyController.setupMongoDB);

// Application Deployment
router.post('/deploy', validateRequest(deploymentSchema), CompanyController.deployApplications);

// Dashboard
router.get('/dashboard', CompanyController.getDashboard);

export default router; 