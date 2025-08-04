# Quick Start Guide

Get your White Label Node.js TypeScript Platform running in minutes!

## Prerequisites

- Node.js 16+ installed
- Docker and Docker Compose (for containerized setup)
- Git

## Option 1: Docker Setup (Recommended)

1. **Clone and navigate to the project**
   ```bash
   git clone <repository-url>
   cd white-label-nodejs
   ```

2. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```

3. **Verify the setup**
   ```bash
   # Check if services are running
   docker-compose ps
   
   # Check application logs
   docker-compose logs app
   ```

4. **Access the application**
   - API: http://localhost:3000
   - Health Check: http://localhost:3000/health
   - MongoDB Express: http://localhost:8081 (admin/admin123)

## Option 2: Local Development Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment**
   ```bash
   cp env.example .env
   # Edit .env with your MongoDB connection
   ```

3. **Start MongoDB** (if not using Docker)
   ```bash
   # Install MongoDB locally or use Docker
   docker run -d -p 27017:27017 --name mongo mongo:6.0
   ```

4. **Build and start**
   ```bash
   npm run build
   npm start
   ```

## Testing the API

### 1. Register a Company
```bash
curl -X POST http://localhost:3000/api/v1/companies/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Company",
    "email": "test@company.com",
    "phone": "1234567890",
    "password": "securepassword123"
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/v1/companies/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@company.com",
    "password": "securepassword123"
  }'
```

### 3. Add KYC (use token from login)
```bash
curl -X POST http://localhost:3000/api/v1/companies/kyc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "gstNumber": "22AAAAA0000A1Z5",
    "panNumber": "ABCDE1234F",
    "bankDetails": {
      "accountNumber": "1234567890",
      "ifscCode": "SBIN0001234",
      "bankName": "State Bank of India",
      "accountHolderName": "Test Company"
    },
    "documents": {
      "gstCertificate": "gst-cert-url",
      "panCard": "pan-card-url",
      "bankStatement": "bank-statement-url"
    }
  }'
```

### 4. Add Credentials
```bash
curl -X POST http://localhost:3000/api/v1/companies/credentials \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "aws": {
      "accessKeyId": "AKIA...",
      "secretAccessKey": "secret...",
      "region": "us-east-1"
    },
    "razorpay": {
      "keyId": "rzp_test_...",
      "keySecret": "secret..."
    }
  }'
```

## Next Steps

1. **Set up AWS credentials** in your `.env` file
2. **Configure your domain** for SSL certificates
3. **Deploy your first application** using the deployment endpoints

## Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Check what's using port 3000
   lsof -i :3000
   # Kill the process or change port in .env
   ```

2. **MongoDB connection failed**
   ```bash
   # Check if MongoDB is running
   docker-compose ps mongo
   # Check MongoDB logs
   docker-compose logs mongo
   ```

3. **Build errors**
   ```bash
   # Clear node_modules and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

### Logs

- **Application logs**: `docker-compose logs app`
- **MongoDB logs**: `docker-compose logs mongo`
- **All logs**: `docker-compose logs`

## Development

### Running Tests
```bash
npm test
```

### Development Mode
```bash
npm run dev
```

### Linting
```bash
npm run lint
npm run format
```

## Production Deployment

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Set production environment variables**
   ```bash
   NODE_ENV=production
   MONGODB_URI=your-production-mongodb-uri
   JWT_SECRET=your-production-jwt-secret
   ```

3. **Start the application**
   ```bash
   npm start
   ```

## Support

- Check the main [README.md](README.md) for detailed documentation
- Review API documentation in the README
- Check logs for error details

Happy coding! 🚀 