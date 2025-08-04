import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ApiResponse } from '@/types';

export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      res.status(400).json({
        success: false,
        message: 'Validation error',
        error: error.details[0].message
      } as ApiResponse);
      return;
    }
    
    next();
  };
};

// Validation schemas
export const companyRegistrationSchema = Joi.object({
  name: Joi.string().required().min(2).max(100),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^[0-9]{10}$/).required(),
  password: Joi.string().min(8).required()
});

export const companyLoginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

export const kycSchema = Joi.object({
  gstNumber: Joi.string().pattern(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/).required(),
  panNumber: Joi.string().pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).required(),
  bankDetails: Joi.object({
    accountNumber: Joi.string().min(9).max(18).required(),
    ifscCode: Joi.string().pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/).required(),
    bankName: Joi.string().required(),
    accountHolderName: Joi.string().required()
  }).required(),
  documents: Joi.object({
    gstCertificate: Joi.string().required(),
    panCard: Joi.string().required(),
    bankStatement: Joi.string().required()
  }).required()
});

export const credentialsSchema = Joi.object({
  aws: Joi.object({
    accessKeyId: Joi.string().required(),
    secretAccessKey: Joi.string().required(),
    region: Joi.string().default('us-east-1')
  }).required(),
  razorpay: Joi.object({
    keyId: Joi.string().required(),
    keySecret: Joi.string().required()
  }).required(),
  otherCredentials: Joi.object().default({})
});

export const instanceSchema = Joi.object({
  instanceType: Joi.string().default('t3.micro')
});

export const domainSchema = Joi.object({
  domainName: Joi.string().domain().required(),
  subdomains: Joi.array().items(Joi.string()).default([]),
  instanceId: Joi.string().required()
});

export const mongoDBSchema = Joi.object({
  instanceId: Joi.string().required(),
  sshKeyPath: Joi.string().required()
});

export const deploymentSchema = Joi.object({
  instanceId: Joi.string().required(),
  repositories: Joi.array().items(Joi.object({
    repoUrl: Joi.string().uri().required(),
    repoName: Joi.string().required(),
    branch: Joi.string().default('main'),
    environmentVariables: Joi.object().default({})
  })).min(1).required(),
  sshKeyPath: Joi.string().required()
}); 