export interface Company {
  _id?: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  status: 'pending' | 'active' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

export interface CompanyKYC {
  _id?: string;
  companyId: string;
  gstNumber: string;
  panNumber: string;
  bankDetails: {
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    accountHolderName: string;
  };
  documents: {
    gstCertificate: string;
    panCard: string;
    bankStatement: string;
  };
  status: 'pending' | 'verified' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

export interface CompanyCredentials {
  _id?: string;
  companyId: string;
  aws: {
    accessKeyId: string;
    secretAccessKey: string;
    region: string;
  };
  razorpay: {
    keyId: string;
    keySecret: string;
  };
  otherCredentials: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Instance {
  _id?: string;
  companyId: string;
  instanceId: string;
  publicIp: string;
  privateIp: string;
  instanceType: string;
  status: 'creating' | 'running' | 'stopped' | 'terminated';
  region: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Domain {
  _id?: string;
  companyId: string;
  instanceId: string;
  domainName: string;
  subdomains: string[];
  sslCertificate: {
    certificateArn?: string;
    status: 'pending' | 'active' | 'expired';
    expiryDate?: Date;
  };
  status: 'pending' | 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

export interface MongoDBSetup {
  _id?: string;
  companyId: string;
  instanceId: string;
  connectionString: string;
  databaseName: string;
  adminUser: {
    username: string;
    password: string;
  };
  replicaSet: {
    name: string;
    members: string[];
  };
  status: 'pending' | 'active' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

export interface Environment {
  _id?: string;
  companyId: string;
  instanceId: string;
  repoName: string;
  environmentVariables: Record<string, string>;
  status: 'pending' | 'active' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

export interface Deployment {
  _id?: string;
  companyId: string;
  instanceId: string;
  repoName: string;
  branch: string;
  commitHash: string;
  status: 'pending' | 'deploying' | 'success' | 'failed';
  logs: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  _id?: string;
  companyId: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
} 