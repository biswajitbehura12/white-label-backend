import request from 'supertest';
import { app } from '../src/index';
import mongoose from 'mongoose';

beforeEach(async () => {
  await mongoose.connection.collection('companies').deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('White Label Platform API', () => {
  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('White Label Platform is running');
    });
  });

  describe('Company Registration', () => {
    it('should register a new company', async () => {
      const companyData = {
        name: 'Test Company',
        email: 'test@company.com',
        phone: '1234567890',
        password: 'securepassword123'
      };

      const response = await request(app)
        .post('/api/v1/companies/register')
        .send(companyData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.company.name).toBe(companyData.name);
      expect(response.body.data.token).toBeDefined();
    });

    it('should reject duplicate email', async () => {
      const companyData = {
        name: 'Test Company 2',
        email: 'test@company.com', // Same email as above
        phone: '1234567891',
        password: 'securepassword123'
      };

      // First registration
      await request(app)
        .post('/api/v1/companies/register')
        .send({
          name: 'Test Company',
          email: 'test@company.com',
          phone: '1234567890',
          password: 'securepassword123'
        });

      // Duplicate registration
      const response = await request(app)
        .post('/api/v1/companies/register')
        .send(companyData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Company Login', () => {
    beforeEach(async () => {
      // Ensure user exists before login tests
      await request(app)
        .post('/api/v1/companies/register')
        .send({
          name: 'Test Company',
          email: 'test@company.com',
          phone: '1234567890',
          password: 'securepassword123'
        });
    });

    it('should login with valid credentials', async () => {
      const loginData = {
        email: 'test@company.com',
        password: 'securepassword123'
      };

      const response = await request(app)
        .post('/api/v1/companies/login')
        .send(loginData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      const loginData = {
        email: 'test@company.com',
        password: 'wrongpassword'
      };

      const response = await request(app)
        .post('/api/v1/companies/login')
        .send(loginData);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});