# White Label Node.js TypeScript Platform

A comprehensive white-label platform for managing company infrastructure, AWS instances, MongoDB setup, and application deployments.

## Features

### 🏢 Company Management
- Company registration and authentication
- KYC (Know Your Customer) management with GST, PAN, and bank details
- Credential management for AWS, Razorpay, and other services

### ☁️ AWS Infrastructure
- Automated EC2 instance creation and management
- Domain and SSL certificate setup
- DNS record management with Route53

### 🗄️ MongoDB Setup
- Automated MongoDB Community Edition installation
- Replica set configuration
- Admin user creation and IP whitelisting
- Connection string generation

### 🚀 Application Deployment
- Multi-repository deployment support
- Environment variable management
- PM2 process management
- Nginx configuration automation
- Automatic build and deployment

### 🔧 Technical Features
- TypeScript with strict type checking
- MongoDB with Mongoose ODM
- JWT authentication
- Request validation with Joi
- Comprehensive logging with Winston
- Security middleware (Helmet, CORS)
- Rate limiting and compression

## Prerequisites

- Node.js 16+ 
- MongoDB 4.4+
- AWS Account with EC2, ACM, and Route53 access
- SSH key pair for AWS instances

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd white-label-nodejs
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Build the application**
   ```bash
   npm run build
   ```

5. **Start the server**
   ```bash
   npm start
   ```

## Environment Variables

Copy `env.example` to `.env` and configure:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/white-label-platform

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# AWS Configuration
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
```

## API Documentation

### Authentication

#### Register Company
```http
POST /api/v1/companies/register
Content-Type: application/json

{
  "name": "Company Name",
  "email": "company@example.com",
  "phone": "1234567890",
  "password": "securepassword"
}
```

#### Login
```http
POST /api/v1/companies/login
Content-Type: application/json

{
  "email": "company@example.com",
  "password": "securepassword"
}
```

### KYC Management

#### Add KYC Details
```http
POST /api/v1/companies/kyc
Authorization: Bearer <token>
Content-Type: application/json

{
  "gstNumber": "22AAAAA0000A1Z5",
  "panNumber": "ABCDE1234F",
  "bankDetails": {
    "accountNumber": "1234567890",
    "ifscCode": "SBIN0001234",
    "bankName": "State Bank of India",
    "accountHolderName": "Company Name"
  },
  "documents": {
    "gstCertificate": "gst-cert-url",
    "panCard": "pan-card-url",
    "bankStatement": "bank-statement-url"
  }
}
```

### Credentials Management

#### Add Credentials
```http
POST /api/v1/companies/credentials
Authorization: Bearer <token>
Content-Type: application/json

{
  "aws": {
    "accessKeyId": "AKIA...",
    "secretAccessKey": "secret...",
    "region": "us-east-1"
  },
  "razorpay": {
    "keyId": "rzp_test_...",
    "keySecret": "secret..."
  }
}
```

### Instance Management

#### Create AWS Instance
```http
POST /api/v1/companies/instances
Authorization: Bearer <token>
Content-Type: application/json

{
  "instanceType": "t3.micro"
}
```

#### Get Instance Status
```http
GET /api/v1/companies/instances/:instanceId/status
Authorization: Bearer <token>
```

### Domain Management

#### Setup Domain and SSL
```http
POST /api/v1/companies/domains
Authorization: Bearer <token>
Content-Type: application/json

{
  "domainName": "example.com",
  "subdomains": ["api", "admin"],
  "instanceId": "i-1234567890abcdef0"
}
```

### MongoDB Setup

#### Setup MongoDB
```http
POST /api/v1/companies/mongodb
Authorization: Bearer <token>
Content-Type: application/json

{
  "instanceId": "i-1234567890abcdef0",
  "sshKeyPath": "/path/to/your/key.pem"
}
```

### Application Deployment

#### Deploy Applications
```http
POST /api/v1/companies/deploy
Authorization: Bearer <token>
Content-Type: application/json

{
  "instanceId": "i-1234567890abcdef0",
  "sshKeyPath": "/path/to/your/key.pem",
  "repositories": [
    {
      "repoUrl": "https://github.com/company/frontend.git",
      "repoName": "frontend",
      "branch": "main",
      "environmentVariables": {
        "API_URL": "https://api.example.com",
        "NODE_ENV": "production"
      }
    },
    {
      "repoUrl": "https://github.com/company/backend.git",
      "repoName": "backend",
      "branch": "main",
      "environmentVariables": {
        "PORT": "3000",
        "NODE_ENV": "production"
      }
    }
  ]
}
```

### Dashboard

#### Get Dashboard Data
```http
GET /api/v1/companies/dashboard
Authorization: Bearer <token>
```

## Workflow

### 1. Company Registration
1. Register company with basic details
2. Add KYC information (GST, PAN, bank details)
3. Add AWS and other service credentials

### 2. Infrastructure Setup
1. Create AWS EC2 instance
2. Setup domain and SSL certificate
3. Install and configure MongoDB Community Edition

### 3. Application Deployment
1. Deploy multiple repositories to the instance
2. Configure environment variables
3. Setup Nginx routing and PM2 process management

## Development

### Scripts

```bash
# Development
npm run dev          # Start development server with hot reload

# Build
npm run build        # Build TypeScript to JavaScript

# Production
npm start           # Start production server

# Testing
npm test            # Run tests

# Linting
npm run lint        # Run ESLint
npm run format      # Format code with Prettier
```

### Project Structure

```
src/
├── config/         # Configuration files
├── controllers/    # Request handlers
├── middleware/     # Express middleware
├── models/         # Mongoose models
├── routes/         # API routes
├── services/       # Business logic services
├── types/          # TypeScript type definitions
└── index.ts        # Application entry point
```

## Security

- JWT-based authentication
- Password hashing with bcrypt
- Input validation with Joi
- Security headers with Helmet
- CORS protection
- Rate limiting

## Monitoring

- Winston logging
- Request/response logging
- Error tracking
- Health check endpoint

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions, please contact the development team. 